import { music } from '../audio/music';
import { State, type Ctx } from '../core/state';
import { storage } from '../core/storage';
import { type BestRecord, updateBest } from '../game/save';
import { party } from '../game/party';
import { session } from '../game/session';
import { PAL } from '../gfx/draw';
import { drawText, fitScale, wrap } from '../gfx/font';
import { MistBackdrop } from '../gfx/mist';
import { formatTime, TitleState } from './title';

const CREDITS: Array<[string, string?]> = [
  ['Les Lanternes de Brumeterre'],
  [''],
  ['Les trois grandes Lanternes brûlent à nouveau.'],
  ['La brume s’est retirée au large, là où elle chante pour les poissons.'],
  ['À Vieille-Mèche, on a ressorti les tables sur la place.'],
  [''],
  ['Bram, le Veilleur', 'a gardé la flamme du hameau.'],
  ['Sarn, la Lame-Vent', 'a promis de ne plus jamais laisser personne marcher seul.'],
  ['Ilore, la Tisseuse', 'a recousu le ciel, un fil à la fois.'],
  ['Vesperin, le Chantebrume', 'a appris à la brume une chanson qu’elle n’oubliera pas.'],
  [''],
  ['Un jeu de la collection Web Gamio'],
  ['Graphismes, musique et sons générés en code'],
  ['Merci d’avoir joué !'],
];

/** Fin du jeu : générique qui défile, temps de jeu et record. */
export class EndingState extends State {
  readonly id = 'ending';
  private t = 0;
  private bg = new MistBackdrop();
  private record = false;
  private time: number;
  private leaving = false;

  constructor(c: Ctx) {
    super(c);
    this.time = session.playtime;
    updateBest();
    const best = storage.get<BestRecord>('best', {});
    if (!best.time || this.time < best.time) {
      storage.set('best', { ...best, time: this.time });
      this.record = true;
    }
  }

  enter(): void {
    music.play('titre', 2);
    document.body.classList.add('in-menu'); // pas de croix directionnelle sur le générique
  }

  exit(): void {
    document.body.classList.remove('in-menu');
  }

  update(dt: number): void {
    this.t += dt;
    const inp = this.c.input;
    if (this.t > 6 && (inp.pressed('confirm') || inp.pressed('cancel') || inp.pressed('pause') || inp.tap) && !this.leaving) {
      if (inp.tap) inp.consumeTap();
      inp.consume('confirm');
      inp.consume('cancel');
      inp.consume('pause');
      this.leaving = true;
      this.c.game.fadeTo(() => this.c.game.set(new TitleState(this.c)), 1.2);
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h, ui } = this.c.display;
    this.bg.render(ctx, w, h, this.t);
    // lueurs des trois Lanternes à l'horizon
    for (let i = 0; i < 3; i++) {
      const x = w * (0.25 + i * 0.25);
      const y = h * 0.82 + Math.sin(this.t + i) * 2;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 60 * ui);
      g.addColorStop(0, 'rgba(255,196,106,0.55)');
      g.addColorStop(1, 'rgba(255,196,106,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 60 * ui, y - 60 * ui, 120 * ui, 120 * ui);
      ctx.fillStyle = '#ffe8a0';
      ctx.fillRect(Math.round(x - 2 * ui), Math.round(y - 3 * ui), 4 * ui, 6 * ui);
    }

    // générique qui défile
    const lh = 13 * ui;
    let y = h - this.t * 18 * ui;
    const maxW = Math.min(w - 20 * ui, 420 * ui);
    for (const [a, b] of CREDITS) {
      if (!a) {
        y += lh;
        continue;
      }
      const title = a === CREDITS[0][0];
      const s = title ? fitScale(a, maxW, ui * 2) : ui;
      for (const l of title ? [a] : wrap(a, maxW, ui)) {
        drawText(ctx, l, w / 2, y, { scale: s, align: 'center', color: title ? PAL.gold : b ? '#ffe8a0' : '#dfe4ff' });
        y += title ? 22 * ui : lh;
      }
      if (b)
        for (const l of wrap(b, maxW, ui)) {
          drawText(ctx, l, w / 2, y, { scale: ui, align: 'center', color: PAL.dim });
          y += lh;
        }
      y += 4 * ui;
    }

    // récapitulatif, une fois le générique passé
    if (y < h * 0.35) {
      const a = Math.min(1, (h * 0.35 - y) / (60 * ui));
      const lv = Math.max(...party.heroes.map((x) => x.level));
      const lines = [
        `Temps de jeu : ${formatTime(this.time)}`,
        `Niveau du groupe : ${lv}`,
        this.record ? '★ Nouveau meilleur temps ! ★' : `Meilleur temps : ${formatTime(storage.get<BestRecord>('best', {}).time ?? this.time)}`,
      ];
      lines.forEach((l, i) =>
        drawText(ctx, l, w / 2, h * 0.38 + i * 16 * ui, { scale: ui, align: 'center', color: i === 2 && this.record ? PAL.gold : '#dfe4ff', alpha: a }),
      );
      drawText(ctx, this.c.input.device === 'touch' ? 'Toucher : retour au titre' : 'Valider : retour au titre', w / 2, h * 0.38 + 60 * ui, { scale: ui, align: 'center', color: PAL.dim, alpha: a * (0.6 + 0.4 * Math.sin(this.t * 3)) });
    } else if (this.t > 6) {
      drawText(ctx, this.c.input.device === 'touch' ? 'Toucher : passer' : 'Valider : passer', w - 8 * ui, 34 * ui, { scale: ui, align: 'right', color: PAL.dim, alpha: 0.6 });
    }
  }
}
