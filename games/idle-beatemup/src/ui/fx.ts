// Couche DOM au-dessus du canvas : chiffres de dégâts, noms de synergies,
// barres de vie au-dessus des ennemis, bulle de réplique de Gaspard.
// Les positions 3D sont projetées à l'écran à chaque image.

import type { Scene } from '@babylonjs/core/scene';
import type { Camera } from '@babylonjs/core/Cameras/camera';
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector';

export type NumKind = 'dmg' | 'crit' | 'heal' | 'hurt' | 'miss' | 'guard' | 'loot';

interface Floater {
  el: HTMLElement;
  pos: Vector3;
  t: number;
  life: number;
  rise: number;
}

interface Bar {
  el: HTMLElement;
  fill: HTMLElement;
  used: boolean;
  /** Crans de carapace affichés sous la barre (nombre et total dessinés). */
  shell?: HTMLElement;
  drawn: string;
}

export class Fx {
  private floaters: Floater[] = [];
  private bars = new Map<object, Bar>();
  private bubbleEl: HTMLElement;
  private bubbleT = 0;
  private bubblePos: (() => Vector3) | null = null;
  private comboEl: HTMLElement;
  private comboT = 0;
  private ultEl: HTMLElement;
  private ultT = 0;
  private tmp = Vector3.Zero();
  /** Taches d'encre sur les bords de l'écran, et temps restant. */
  private inkEl: HTMLElement | null = null;
  private inkT = 0;

  constructor(
    private layer: HTMLElement,
    private scene: Scene,
    private camera: Camera,
    private canvas: HTMLCanvasElement,
  ) {
    this.bubbleEl = this.make('bubble');
    this.bubbleEl.hidden = true;
    this.comboEl = this.make('combo');
    this.comboEl.hidden = true;
    this.ultEl = this.make('ult');
    this.ultEl.hidden = true;
  }

  private make(cls: string): HTMLElement {
    const el = document.createElement('div');
    el.className = cls;
    this.layer.appendChild(el);
    return el;
  }

  /** Projette un point du monde en pixels CSS ; null s'il est derrière la caméra. */
  project(p: Vector3): { x: number; y: number } | null {
    const eng = this.scene.getEngine();
    const w = eng.getRenderWidth();
    const h = eng.getRenderHeight();
    const vp = this.camera.viewport.toGlobal(w, h);
    Vector3.ProjectToRef(p, Matrix.IdentityReadOnly, this.scene.getTransformMatrix(), vp, this.tmp);
    if (this.tmp.z < 0 || this.tmp.z > 1) return null;
    return { x: (this.tmp.x * this.canvas.clientWidth) / w, y: (this.tmp.y * this.canvas.clientHeight) / h };
  }

  number(pos: Vector3, text: string, kind: NumKind, color?: string): void {
    const el = this.make(`num num-${kind}`);
    el.textContent = text;
    if (color) el.style.color = color;
    this.floaters.push({ el, pos: pos.clone(), t: 0, life: kind === 'crit' ? 1.0 : 0.8, rise: kind === 'heal' ? 40 : 55 });
  }

  /** « Poches cousues » : un objet file de l'ennemi à la poche, sans rien arrêter. */
  rafle(from: Vector3, to: Vector3, color: string): void {
    const a = this.project(from.add(new Vector3(0, 0.7, 0)));
    const b = this.project(to);
    if (!a || !b) return;
    const el = this.make('rafle-fly');
    el.style.background = color;
    el.style.transform = `translate(${a.x}px, ${a.y}px)`;
    requestAnimationFrame(() => {
      el.style.transition = 'transform 0.5s cubic-bezier(.45,-0.6,.6,1)';
      el.style.transform = `translate(${b.x}px, ${b.y}px) rotate(400deg) scale(0.7)`;
    });
    setTimeout(() => {
      el.remove();
      this.number(to.add(new Vector3(0, 0.5, 0)), 'Raflé !', 'loot', '#8fc0ff');
    }, 520);
  }

  /** Pièces qui volent de l'ennemi vers la bourse ; `onArrive` à l'arrivée de la première. */
  coins(pos: Vector3, count: number, target: HTMLElement, onArrive: () => void): void {
    const s = this.project(pos);
    const r = target.getBoundingClientRect();
    if (!s || r.width === 0) {
      onArrive();
      return;
    }
    let arrived = false;
    for (let i = 0; i < count; i++) {
      const el = this.make('coin-fly');
      const ox = (Math.random() - 0.5) * 40;
      const oy = (Math.random() - 0.5) * 30;
      el.style.transform = `translate(${s.x + ox}px, ${s.y + oy}px)`;
      requestAnimationFrame(() => {
        el.style.transition = `transform ${0.45 + i * 0.08}s cubic-bezier(.5,-0.4,.7,1), opacity 0.2s ${0.4 + i * 0.08}s`;
        el.style.transform = `translate(${r.left + r.width / 2}px, ${r.top + r.height / 2}px) scale(0.7)`;
        el.style.opacity = '0';
      });
      setTimeout(() => {
        el.remove();
        if (!arrived) {
          arrived = true;
          onArrive();
        }
      }, 480 + i * 80);
    }
  }

  /** Nom de synergie ou de combo, au-dessus de Gaspard. */
  combo(text: string): void {
    this.comboEl.textContent = text;
    this.comboEl.hidden = false;
    this.comboEl.classList.remove('pop');
    void this.comboEl.offsetWidth; // relance l'animation CSS
    this.comboEl.classList.add('pop');
    this.comboT = 1.2;
  }

  /** Nom du coup ultime, en très grand au milieu de l'écran. */
  ultimate(text: string): void {
    this.ultEl.textContent = text;
    this.ultEl.hidden = false;
    this.ultEl.classList.remove('pop');
    void this.ultEl.offsetWidth;
    this.ultEl.classList.add('pop');
    this.ultT = 1.1;
  }

  /** Bulle de réplique attachée à un point (tête de Gaspard). */
  say(text: string, at: () => Vector3, dur = 3.2): void {
    this.bubbleEl.textContent = text;
    this.bubbleEl.hidden = false;
    this.bubblePos = at;
    this.bubbleT = dur;
  }

  /** Barre de vie au-dessus d'un ennemi ; appeler à chaque image, puis `endBars`. */
  bar(key: object, pos: Vector3, ratio: number, kind: 'enemy' | 'shield' = 'enemy', shell = 0, shellMax = 0): void {
    let b = this.bars.get(key);
    if (!b) {
      const el = this.make('ebar');
      const fill = document.createElement('i');
      el.appendChild(fill);
      b = { el, fill, used: true, drawn: '' };
      this.bars.set(key, b);
    }
    b.used = true;
    const s = this.project(pos);
    // Carapace debout : la barre reste visible, même à pleine vie.
    if (!s || (ratio >= 0.999 && !shell)) {
      b.el.style.display = 'none';
      return;
    }
    b.el.style.display = '';
    b.el.classList.toggle('shielded', kind === 'shield');
    b.el.style.transform = `translate(${s.x - 22}px, ${s.y}px)`;
    b.fill.style.width = `${Math.max(0, ratio) * 100}%`;
    const want = shell > 0 ? `${shell}/${shellMax}` : '';
    if (want === b.drawn) return;
    b.drawn = want;
    if (!b.shell) {
      b.shell = document.createElement('span');
      b.shell.className = 'eshell';
      b.el.appendChild(b.shell);
    }
    b.shell.innerHTML = shell > 0 ? Array.from({ length: shellMax }, (_, i) => `<s${i < shell ? '' : ' class="gone"'}></s>`).join('') : '';
  }

  /**
   * Des losanges aux pieds d'un héros (les appuis de Noé), en page : aucun appel de dessin.
   * Comme `bar` : à appeler à chaque image.
   */
  pips(key: object, pos: Vector3, n: number): void {
    let b = this.bars.get(key);
    if (!b) {
      const el = this.make('epips');
      const fill = document.createElement('i');
      el.appendChild(fill);
      b = { el, fill, used: true, drawn: '' };
      this.bars.set(key, b);
    }
    b.used = true;
    const s = this.project(pos);
    b.el.style.display = s && n > 0 ? '' : 'none';
    if (!s || n <= 0) return;
    b.el.style.transform = `translate(${s.x}px, ${s.y}px)`;
    const want = '◆'.repeat(n);
    if (want !== b.drawn) b.fill.textContent = b.drawn = want;
  }

  /** Encre : trois ou quatre taches sur les bords, qui fondent ; le centre reste libre. */
  ink(duration: number): void {
    this.inkClear();
    const el = this.make('ink-screen');
    el.setAttribute('aria-hidden', 'true');
    el.style.animationDuration = `${duration}s`;
    // Gauche, droite, haut, bas : une tache par bord, placée au hasard le long de celui-ci.
    const r = (a: number, b: number) => a + Math.random() * (b - a);
    const spots = [[0, r(25, 75)], [100, r(20, 70)], [r(15, 45), 0], [r(55, 90), 100]].slice(0, Math.random() < 0.5 ? 3 : 4);
    for (const [x, y] of spots) {
      const blot = document.createElement('i');
      blot.style.cssText = `left:${x}%;top:${y}%;--s:${r(0.8, 1.2).toFixed(2)};--a:${Math.round(r(0, 360))}deg`;
      el.appendChild(blot);
    }
    this.inkEl = el;
    this.inkT = duration;
  }

  inkClear(): void {
    this.inkEl?.remove();
    this.inkEl = null;
    this.inkT = 0;
  }

  endBars(): void {
    for (const [k, b] of this.bars) {
      if (!b.used) {
        b.el.remove();
        this.bars.delete(k);
      } else b.used = false;
    }
  }

  clear(): void {
    for (const f of this.floaters) f.el.remove();
    this.floaters = [];
    for (const b of this.bars.values()) b.el.remove();
    this.bars.clear();
    this.bubbleEl.hidden = true;
    this.comboEl.hidden = true;
    this.ultEl.hidden = true;
    this.inkClear();
  }

  /** Où un chiffre a le droit de se poser (voir render/degats.ts). */
  protected borner(x: number, y: number): [number, number] {
    return [x, y];
  }

  /** `speed` : en ×2 les chiffres défilent deux fois plus vite ; les répliques, non. */
  update(dt: number, speed = 1): void {
    // L'encre suit le temps de jeu (vitesse ×2 comprise).
    if (this.inkT > 0) {
      this.inkT -= dt * speed;
      if (this.inkT <= 0) this.inkClear();
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.t += dt * speed;
      const k = f.t / f.life;
      if (k >= 1) {
        f.el.remove();
        this.floaters.splice(i, 1);
        continue;
      }
      const s = this.project(f.pos);
      if (!s) continue;
      const [x, y] = this.borner(s.x, s.y - f.rise * (1 - (1 - k) ** 2));
      const sc = k < 0.15 ? 0.6 + (k / 0.15) * 0.6 : 1.2 - Math.min(0.2, (k - 0.15) * 0.5);
      f.el.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${sc})`;
      f.el.style.opacity = String(k > 0.7 ? (1 - k) / 0.3 : 1);
    }
    if (this.bubbleT > 0) {
      this.bubbleT -= dt;
      const s = this.bubblePos && this.project(this.bubblePos());
      if (s) this.bubbleEl.style.transform = `translate(-30%, -100%) translate(${s.x}px, ${s.y}px)`;
      if (this.bubbleT <= 0) this.bubbleEl.hidden = true;
    }
    if (this.ultT > 0) {
      this.ultT -= dt;
      if (this.ultT <= 0) this.ultEl.hidden = true;
    }
    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) this.comboEl.hidden = true;
    }
  }
}
