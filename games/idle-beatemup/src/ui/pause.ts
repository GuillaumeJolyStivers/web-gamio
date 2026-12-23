// Menu Pause en trois volets : Réglages (son, volumes, qualité), Aide (les
// présentations de Gaspard à relire) et Sauvegarde (export, import, effacement).

import { parseBackup, exportText, wipeGame, writeBackup, type Backup } from '../core/backup';
import { SaveError, type SaveData } from '../core/save';
import { STEPS } from '../game/guide';
import { stageLabel } from '../game/waves';
import { fmt } from '../game/economy';

export interface PauseHooks {
  save: () => SaveData;
  /** Écrit la partie en cours (avant un export). */
  persist: () => void;
  /** Arrête la boucle de jeu (avant un rechargement). */
  halt: () => void;
  setVolumes: (sfx: number, music: number) => void;
  toggleMute: () => void;
  skipGuide: () => void;
  blip: (pitch?: number) => void;
}

type Tab = 'reglages' | 'graphismes' | 'aide' | 'sauvegarde';
const TABS: Tab[] = ['reglages', 'graphismes', 'aide', 'sauvegarde'];

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export class PauseMenu {
  private tab: Tab = 'reglages';
  private pending: Backup | null = null;
  private root = $('pause');
  private area = $<HTMLTextAreaElement>('saveText');
  private msg = $('saveMsg');
  private file = $<HTMLInputElement>('saveFile');

  constructor(private hooks: PauseHooks) {
    for (const b of this.root.querySelectorAll<HTMLElement>('[data-ptab]')) {
      b.addEventListener('click', () => {
        hooks.blip();
        this.show(b.dataset.ptab as Tab);
      });
    }
    $('muteToggle').addEventListener('click', () => {
      hooks.toggleMute();
      this.sync();
    });
    for (const id of ['volSfx', 'volMusic']) {
      $(id).addEventListener('input', () => {
        hooks.setVolumes(Number($<HTMLInputElement>('volSfx').value) / 100, Number($<HTMLInputElement>('volMusic').value) / 100);
        this.sync();
      });
    }
    $('volSfx').addEventListener('change', () => hooks.blip(1.2));
    $('guideSkipAll').addEventListener('click', () => {
      hooks.blip();
      hooks.skipGuide();
      this.renderHelp();
    });

    $('copyBtn').addEventListener('click', () => void this.copy());
    $('downloadBtn').addEventListener('click', () => this.download());
    $('fileBtn').addEventListener('click', () => this.file.click());
    this.file.addEventListener('change', () => void this.readFile());
    $('importBtn').addEventListener('click', () => this.check());
    this.area.addEventListener('input', () => this.cancel());
    $('importNo').addEventListener('click', () => {
      hooks.blip(0.8);
      this.cancel();
      $('importBtn').focus({ preventScroll: true });
    });
    $('importYes').addEventListener('click', () => this.apply());

    // Effacement : trois boutons successifs, chacun à sa place, pour éviter le double clic.
    $('wipeBtn').addEventListener('click', () => this.wipeStep(1));
    $('wipeNext').addEventListener('click', () => this.wipeStep(2));
    $('wipeYes').addEventListener('click', () => {
      hooks.halt();
      wipeGame();
      this.reload();
    });
    for (const b of this.root.querySelectorAll('.wipe-no')) b.addEventListener('click', () => this.wipeStep(0, true));
  }

  /** À chaque ouverture de la Pause : volets remis à zéro. */
  open(): void {
    this.cancel();
    this.wipeStep(0);
    this.say('');
    this.area.value = '';
    this.show('reglages');
    this.sync();
  }

  show(tab: Tab): void {
    this.tab = tab;
    for (const b of this.root.querySelectorAll<HTMLElement>('[data-ptab]')) b.setAttribute('aria-selected', String(b.dataset.ptab === tab));
    for (const p of this.root.querySelectorAll<HTMLElement>('[data-ppanel]')) p.hidden = p.dataset.ppanel !== tab;
    $('pauseBody').scrollTop = 0;
    if (tab === 'aide') this.renderHelp();
  }

  /** LB / RB : volet précédent ou suivant. */
  cycle(dir: 1 | -1): void {
    this.show(TABS[(TABS.indexOf(this.tab) + dir + TABS.length) % TABS.length]);
    this.root.querySelector<HTMLElement>(`[data-ptab="${this.tab}"]`)?.focus({ preventScroll: true });
  }

  /** « Retour » : ferme d'abord une confirmation ouverte. */
  back(): boolean {
    if (this.pending) {
      this.cancel();
      return true;
    }
    if (!$('wipe1').hidden || !$('wipe2').hidden) {
      this.wipeStep(0, true);
      return true;
    }
    return false;
  }

  sync(): void {
    const s = this.hooks.save();
    $('muteToggle').textContent = s.muted ? 'Son coupé — activer' : 'Son activé — couper';
    for (const [id, v] of [['volSfx', s.volSfx], ['volMusic', s.volMusic]] as const) {
      const pct = Math.round(v * 100);
      $<HTMLInputElement>(id).value = String(pct);
      $(`${id}Out`).textContent = `${pct} %`;
    }
  }

  private renderHelp(): void {
    const g = this.hooks.save().guide;
    const list = $('helpList');
    list.textContent = '';
    for (const step of STEPS) {
      // Les cartes « toujours » ne sont relues qu'une fois vues, même guide passé.
      if (!g.seen.includes(step.id) && (!g.off || step.always)) continue;
      const item = document.createElement('article');
      for (const [tag, cls, value] of [['h3', '', step.title], ['p', 'quip', `« ${step.line} »`], ['p', '', step.todo]] as const) {
        const el = document.createElement(tag);
        el.className = cls;
        el.textContent = value;
        item.appendChild(el);
      }
      list.appendChild(item);
    }
    const left = STEPS.length - list.childElementCount;
    $('helpLeft').textContent = left > 0 ? `Encore ${left} découverte${left > 1 ? 's' : ''} à venir.` : '';
    $('guideSkipAll').hidden = g.off || left <= 0;
  }

  // --- Sauvegarde ---------------------------------------------------------------

  private say(text: string, bad = false): void {
    this.msg.textContent = text;
    this.msg.classList.toggle('bad', bad);
    if (text) this.msg.scrollIntoView({ block: 'nearest' });
  }

  private text(): string {
    this.hooks.persist();
    return exportText(this.hooks.save());
  }

  private async copy(): Promise<void> {
    this.cancel();
    const text = this.text();
    this.area.value = text;
    try {
      await navigator.clipboard.writeText(text);
      this.say('Sauvegarde copiée. Garde-la au frais.');
    } catch {
      this.area.focus();
      this.area.select();
      this.say('Copie automatique refusée : le texte est sélectionné, copie-le à la main.', true);
    }
  }

  private download(): void {
    this.cancel();
    const url = URL.createObjectURL(new Blob([this.text()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `cuisine-en-guerre-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.say('Fichier téléchargé.');
  }

  private async readFile(): Promise<void> {
    const f = this.file.files?.[0];
    this.file.value = '';
    if (!f) return;
    this.cancel();
    if (f.size > 1_000_000) return this.say('Fichier beaucoup trop gros pour une sauvegarde.', true);
    try {
      this.area.value = await f.text();
    } catch {
      return this.say('Impossible de lire ce fichier.', true);
    }
    this.check();
  }

  private check(): void {
    this.cancel();
    try {
      this.pending = parseBackup(this.area.value);
    } catch (e) {
      this.hooks.blip(0.6);
      this.say(e instanceof SaveError ? e.message : 'Sauvegarde illisible.', true);
      return;
    }
    const s = this.pending.save;
    const cur = this.hooks.save();
    const sum = (x: SaveData) => `stage ${stageLabel(x.stage)}, ${fmt(x.coins)} pièces, ${x.prestiges} réouverture${x.prestiges > 1 ? 's' : ''}`;
    $('importSum').textContent = `Sauvegarde du ${this.pending.date} : ${sum(s)}. Elle remplacera la partie actuelle (${sum(cur)}).`;
    this.say('');
    $('importConfirm').hidden = false;
    $('importNo').focus({ preventScroll: true });
    $('importConfirm').scrollIntoView({ block: 'nearest' });
  }

  private cancel(): void {
    this.pending = null;
    $('importConfirm').hidden = true;
  }

  private apply(): void {
    if (!this.pending) return;
    this.hooks.halt();
    if (!writeBackup(this.pending)) {
      // Rien n'a changé : on relance simplement la page.
      this.say('Stockage indisponible : import impossible.', true);
      setTimeout(() => this.reload(), 2000);
      return;
    }
    this.reload();
  }

  private wipeStep(n: 0 | 1 | 2, focus = false): void {
    $('wipeBtn').hidden = n !== 0;
    $('wipe1').hidden = n !== 1;
    $('wipe2').hidden = n !== 2;
    if (n === 0 && !focus) return;
    this.hooks.blip(n ? 0.7 : 0.9);
    // Le focus va sur « Annuler » : la manette ne confirme pas deux fois par mégarde.
    const el = n === 0 ? $('wipeBtn') : $(`wipe${n}`).querySelector<HTMLElement>('.wipe-no')!;
    el.focus({ preventScroll: true });
    el.parentElement!.scrollIntoView({ block: 'nearest' });
  }

  private reload(): void {
    location.replace(location.pathname);
  }
}
