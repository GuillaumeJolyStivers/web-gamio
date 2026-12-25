// Où poser la carte de présentation : on mesure ce qui est affiché et on choisit une
// place qui ne cache ni barres de vie, ni capacités, ni boutons, ni panneau. Les règles
// CSS ne suivent pas toutes les combinaisons (un ou deux héros, tiroir, trois formats).

const KEEP = [
  '.back', '.corner button', '.left-col > .ticket', '.left-col > button', '.purse', '.shop', '.bossbar',
  '.abilities button', '.heropanel .hpbar', '.trio',
];

interface Box { x: number; y: number; w: number; h: number }

const overlap = (a: Box, b: Box): number =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

function obstacles(): Box[] {
  const out: Box[] = [];
  for (const el of document.querySelectorAll<HTMLElement>(KEEP.join(','))) {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    // Une marge : ombres, pastilles et touches débordent un peu des boutons.
    out.push({ x: r.left - 6, y: r.top - 8, w: r.width + 12, h: r.height + 14 });
  }
  return out;
}

/**
 * `force` : recherche même si la place actuelle convient (nouvelle carte). Faux : aucune
 * place libre (téléphone, tiroir ouvert) ; la carte doit attendre.
 */
export function placeCard(card: HTMLElement, force = false): boolean {
  if (card.hidden || !card.offsetParent) return true;
  const boxes = obstacles();
  const W = window.innerWidth;
  const H = window.innerHeight;
  const hidden = (b: Box) => boxes.reduce((n, o) => n + overlap(b, o), 0);
  const now = card.getBoundingClientRect();
  const fits = now.left >= 0 && now.top >= 0 && now.right <= W && now.bottom <= H;
  if (!force && fits && hidden({ x: now.left, y: now.top, w: now.width, h: now.height }) === 0) return true;
  // La mêlée (centre gauche) : à éviter quand on a le choix.
  const fight: Box = { x: W * 0.12, y: H * 0.36, w: W * 0.55, h: H * 0.32 };
  // À trois, le bloc laisse une bande libre sur toute la largeur : la carte garde sa taille.
  const max = document.body.classList.contains('a-trois') ? 440 : W - 20;
  const widths = [...new Set([440, 360, 300, 260, W - 20].map((w) => Math.min(w, W - 20, max)))];
  const set = (s: Partial<CSSStyleDeclaration>) => Object.assign(card.style, s);
  let best = null as { x: number; y: number; w: number; mini: boolean; score: number } | null;
  // `mini` (sans la réplique) seulement si la carte entière ne tient nulle part.
  for (const mini of [false, true]) {
    card.classList.toggle('mini', mini);
    for (const w of widths) {
      set({ left: '0px', top: '0px', right: 'auto', bottom: 'auto', width: `${w}px` });
      const h = card.offsetHeight;
      if (h > H - 12) continue;
      for (let y = 6; y <= H - h - 6; y += 8) {
        for (let x = 8; x <= W - w - 8; x += 12) {
          const b = { x, y, w, h };
          // Ce qu'on cache pèse bien plus lourd que la mêlée, puis la hauteur et le centrage.
          const score = hidden(b) * 1000 + overlap(b, fight) + y * 4 + Math.abs(x + w / 2 - W * 0.56) - w * 3;
          if (!best || score < best.score) best = { x, y, w, mini, score };
        }
      }
    }
    if (best && best.score < 1000) break;
  }
  if (!best) return false;
  card.classList.toggle('mini', best.mini);
  set({ left: `${best.x}px`, top: `${best.y}px`, right: 'auto', bottom: 'auto', width: `${best.w}px` });
  return best.score < 1000;
}
