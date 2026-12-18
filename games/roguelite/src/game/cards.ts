// Finale v3.0 : « cartons » illustrés des deux fins, peints au canevas (480 × 270, agrandis en gros
import { tr } from '../core/i18n';
// pixels). Chaque carton est une composition procédurale : flottes, salle du conseil, corps arrêtés,
// coursives envahies, insectes sur une coque de Kessler-9, agents qui emmènent Pell, tiroir de Pell ; fin secrète : antenne, scellés du Conseil.

export type CardId = 'flotte' | 'commande' | 'conseil' | 'arret' | 'jungle' | 'insectes' | 'agents' | 'tiroir' | 'antenne' | 'charte' | 'titre';

export const CARD_W = 480;
export const CARD_H = 270;

/** Petit générateur déterministe (les cartons sont identiques d'une fois sur l'autre). */
function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function stars(g: CanvasRenderingContext2D, r: () => number, n: number, h = CARD_H) {
  for (let k = 0; k < n; k++) {
    g.globalAlpha = 0.3 + r() * 0.7;
    g.fillStyle = r() < 0.8 ? '#fff' : '#b8a0ff';
    g.fillRect(Math.floor(r() * CARD_W), Math.floor(r() * h), 1, 1);
  }
  g.globalAlpha = 1;
}

function grad(g: CanvasRenderingContext2D, a: string, b: string, y0 = 0, y1 = CARD_H) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, a);
  gr.addColorStop(1, b);
  g.fillStyle = gr;
  g.fillRect(0, y0, CARD_W, y1 - y0);
}

/** Silhouette assise ou debout (corps tenu par la Dérive : yeux pâles). */
function figure(g: CanvasRenderingContext2D, x: number, y: number, s: number, seated: boolean, eyes = '#d8ccff') {
  g.fillStyle = '#07060a';
  g.fillRect(x - 4 * s, y - 14 * s, 8 * s, 12 * s); // buste
  g.beginPath();
  g.arc(x, y - 18 * s, 3.6 * s, 0, Math.PI * 2);
  g.fill();
  if (!seated) g.fillRect(x - 3.5 * s, y - 2 * s, 7 * s, 14 * s);
  g.fillStyle = eyes;
  g.fillRect(x - 2 * s, y - 19 * s, 1.2 * s, 0.8 * s);
  g.fillRect(x + 0.8 * s, y - 19 * s, 1.2 * s, 0.8 * s);
}

function ship(g: CanvasRenderingContext2D, x: number, y: number, s: number, trail: boolean) {
  g.fillStyle = '#1a1622';
  g.beginPath();
  g.moveTo(x + 14 * s, y);
  g.lineTo(x - 10 * s, y - 4 * s);
  g.lineTo(x - 14 * s, y);
  g.lineTo(x - 10 * s, y + 4 * s);
  g.closePath();
  g.fill();
  g.fillStyle = '#3a3448';
  g.fillRect(x - 6 * s, y - 1 * s, 10 * s, 2 * s);
  if (trail) {
    const tr = g.createLinearGradient(x - 14 * s, y, x - 60 * s, y);
    tr.addColorStop(0, 'rgba(184,160,255,0.9)');
    tr.addColorStop(1, 'rgba(184,160,255,0)');
    g.fillStyle = tr;
    g.fillRect(x - 60 * s, y - 1 * s, 46 * s, 2 * s);
  }
}

export function paintCard(c: HTMLCanvasElement, id: CardId, text?: string) {
  c.width = CARD_W;
  c.height = CARD_H;
  const g = c.getContext('2d')!;
  const r = rand(id.length * 977 + id.charCodeAt(0));
  g.imageSmoothingEnabled = false;
  switch (id) {
    case 'flotte': {
      // Thessa-IV en bas, des flottes en formation qui quittent l'orbite
      grad(g, '#02030a', '#0a0612');
      stars(g, r, 260);
      const pg = g.createRadialGradient(240, 420, 40, 240, 420, 240);
      pg.addColorStop(0, '#d98b5f');
      pg.addColorStop(0.75, '#5a2416');
      pg.addColorStop(1, 'rgba(30,8,4,0)');
      g.fillStyle = pg;
      g.beginPath();
      g.arc(240, 420, 240, 0, Math.PI * 2);
      g.fill();
      for (let f = 0; f < 3; f++)
        for (let k = 0; k < 7; k++) {
          const x = 60 + f * 140 + (k % 3) * 22 + r() * 6;
          const y = 50 + f * 18 + Math.floor(k / 3) * 14 + (k % 3) * 5;
          ship(g, x, y, 0.8 - f * 0.15, true);
        }
      break;
    }
    case 'commande': {
      // trois postes de pilotage, trois mains sur la même touche, au même instant
      grad(g, '#05060c', '#0c0a14');
      for (let k = 0; k < 3; k++) {
        const x0 = 20 + k * 155;
        g.fillStyle = '#0e1018';
        g.fillRect(x0, 40, 140, 190);
        g.fillStyle = '#1b2434';
        g.fillRect(x0 + 12, 60, 116, 60);
        g.fillStyle = '#b8a0ff';
        g.font = 'bold 10px monospace';
        g.fillText(tr('> EXÉCUTER'), x0 + 22, 95);
        g.fillStyle = '#2a2a36';
        g.fillRect(x0 + 20, 160, 100, 40);
        g.fillStyle = '#ff7ab8';
        g.fillRect(x0 + 62, 172, 16, 10);
        // la main
        g.fillStyle = '#a07c6a';
        g.fillRect(x0 + 58, 140, 24, 30);
        g.fillRect(x0 + 64, 128, 8, 16);
      }
      break;
    }
    case 'conseil': {
      // la salle du conseil : dirigeants immobiles, la carte de la galaxie entièrement coloriée
      grad(g, '#06050a', '#0e0a14');
      g.fillStyle = '#120e1c';
      g.fillRect(80, 20, 320, 110);
      for (let k = 0; k < 420; k++) {
        const a = r() * Math.PI * 4;
        const d = r() * 50;
        g.fillStyle = r() < 0.9 ? '#b8a0ff' : '#ff7ab8';
        g.fillRect(240 + Math.cos(a) * d * 2.6, 75 + Math.sin(a) * d * 0.9, 2, 2);
      }
      g.fillStyle = '#1a1620';
      g.fillRect(40, 190, 400, 18);
      for (let k = 0; k < 9; k++) figure(g, 70 + k * 42, 190, 1.4, true);
      break;
    }
    case 'arret': {
      // une coursive : des corps arrêtés en plein geste
      grad(g, '#08070c', '#14101a');
      g.fillStyle = '#1c1824';
      g.fillRect(0, 210, CARD_W, 60);
      for (let k = 0; k < 6; k++) {
        g.fillStyle = '#100e16';
        g.fillRect(20 + k * 80, 30, 6, 180);
      }
      for (let k = 0; k < 5; k++) figure(g, 70 + k * 85 + r() * 20, 210, 1.6 + r() * 0.3, false);
      break;
    }
    case 'jungle': {
      // les plantes envahissent les coursives
      grad(g, '#060a08', '#0e1610');
      g.fillStyle = '#121a16';
      g.fillRect(0, 220, CARD_W, 50);
      for (let k = 0; k < 7; k++) {
        g.fillStyle = '#0c120e';
        g.fillRect(10 + k * 70, 20, 8, 200);
      }
      for (let k = 0; k < 180; k++) {
        const x = r() * CARD_W;
        const y = 120 + r() * 140;
        g.fillStyle = ['#2f6a3a', '#3f8a46', '#1f4a2a', '#6a9a3a'][Math.floor(r() * 4)];
        g.fillRect(x, y, 2 + r() * 6, 1 + r() * 3);
      }
      for (let k = 0; k < 30; k++) {
        g.strokeStyle = '#2f6a3a';
        g.beginPath();
        let x = r() * CARD_W;
        let y = 0;
        g.moveTo(x, y);
        for (let s = 0; s < 8; s++) {
          x += r() * 8 - 4;
          y += 10 + r() * 14;
          g.lineTo(x, y);
        }
        g.stroke();
      }
      break;
    }
    case 'insectes': {
      // gros plan : une plaque de coque de Kessler-9, rivets, pochoir, et des insectes
      grad(g, '#2a2e36', '#1a1d24');
      for (let y = 0; y < CARD_H; y += 54) {
        g.fillStyle = 'rgba(0,0,0,0.35)';
        g.fillRect(0, y, CARD_W, 2);
        for (let x = 10; x < CARD_W; x += 40) {
          g.fillStyle = '#4a505c';
          g.fillRect(x, y + 8, 3, 3);
        }
      }
      g.fillStyle = 'rgba(200,200,190,0.55)';
      g.font = 'bold 34px monospace';
      g.fillText('KESSLER-9', 120, 150);
      g.fillStyle = 'rgba(120,70,40,0.4)';
      for (let k = 0; k < 40; k++) g.fillRect(r() * CARD_W, r() * CARD_H, 3 + r() * 10, 2 + r() * 5);
      for (let k = 0; k < 9; k++) {
        const x = 40 + r() * 400;
        const y = 30 + r() * 210;
        const a = r() * Math.PI * 2;
        g.save();
        g.translate(x, y);
        g.rotate(a);
        g.fillStyle = '#14100a';
        g.fillRect(-5, -2, 10, 4);
        g.fillRect(4, -1.5, 3, 3);
        g.fillStyle = '#3a5a2a';
        g.fillRect(-4, -1, 6, 2);
        g.strokeStyle = '#14100a';
        for (const s of [-1, 1])
          for (let l = -1; l <= 1; l++) {
            g.beginPath();
            g.moveTo(l * 3, 0);
            g.lineTo(l * 3 + 1, s * 5);
            g.stroke();
          }
        g.restore();
      }
      break;
    }
    case 'agents': {
      // une coursive du Berceau : deux agents en armure encadrent Pell, qui se retourne
      grad(g, '#0a0c12', '#141822');
      g.fillStyle = '#1e2430';
      g.fillRect(0, 215, CARD_W, 55);
      g.fillStyle = '#25d8ff';
      g.globalAlpha = 0.25;
      g.fillRect(0, 40, CARD_W, 3);
      g.globalAlpha = 1;
      for (const x of [190, 290]) {
        g.fillStyle = '#05060a';
        g.fillRect(x - 9, 120, 18, 95);
        g.fillRect(x - 11, 135, 22, 40);
        g.fillStyle = '#d8dcd0';
        g.fillRect(x - 6, 110, 12, 4);
      }
      figure(g, 240, 215, 2.6, false, '#ffc27a');
      break;
    }
    case 'tiroir': {
      // le pupitre de Pell, éteint ; dans le tiroir, une puce « sauvegarde — au cas où »
      grad(g, '#0c0a08', '#18140e');
      g.fillStyle = '#2a2218';
      g.fillRect(40, 40, 400, 120);
      g.fillStyle = '#0a0a0c';
      g.fillRect(70, 55, 140, 80);
      g.fillRect(260, 55, 140, 80);
      g.fillStyle = '#3a3024';
      g.fillRect(60, 170, 360, 80);
      g.fillStyle = '#1a140e';
      g.fillRect(80, 185, 320, 55);
      g.fillStyle = '#2a6a4a';
      g.fillRect(200, 200, 60, 26);
      g.fillStyle = '#c8b070';
      for (let k = 0; k < 6; k++) g.fillRect(204 + k * 9, 226, 4, 5);
      g.fillStyle = '#efe6d0';
      g.fillRect(268, 198, 110, 30);
      g.fillStyle = '#3a2a18';
      g.font = '9px monospace';
      g.fillText(tr('sauvegarde —'), 274, 210);
      g.fillText(tr('au cas où'), 274, 222);
      break;
    }
    case 'antenne': {
      // v3.1, fin secrète : la parabole de la coursive, tournée vers un ciel de nuages rouille, anneaux d'émission
      grad(g, '#07090f', '#1a1218');
      stars(g, r, 120, 150);
      g.fillStyle = '#1a1620';
      g.fillRect(0, 205, CARD_W, 65);
      g.fillStyle = '#0a0c12';
      g.fillRect(228, 150, 24, 60);
      g.fillRect(170, 205, 140, 8);
      g.save();
      g.translate(240, 140);
      g.rotate(-0.45);
      g.fillStyle = '#9aa4b0';
      g.beginPath();
      g.ellipse(0, 0, 64, 20, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#4a5260';
      g.beginPath();
      g.ellipse(0, 3, 56, 14, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#9aa4b0';
      g.fillRect(-1, -46, 2, 44);
      g.restore();
      for (let k = 1; k <= 5; k++) {
        g.strokeStyle = '#7dffd0';
        g.globalAlpha = 0.7 - k * 0.12;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(262, 98, 16 + k * 20, -Math.PI * 0.95, -Math.PI * 0.2);
        g.stroke();
      }
      g.globalAlpha = 1;
      break;
    }
    case 'charte': {
      // v3.1, fin secrète : Thessa-IV sous scellés, vaisseaux du Conseil en orbite, l'anneau de quarantaine
      grad(g, '#05070d', '#0c0a14');
      stars(g, r, 160);
      g.fillStyle = '#2a1812';
      g.beginPath();
      g.arc(240, 420, 250, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#6a3a24';
      g.beginPath();
      g.arc(240, 424, 250, Math.PI * 1.17, Math.PI * 1.83);
      g.lineWidth = 3;
      g.strokeStyle = '#6a3a24';
      g.stroke();
      g.strokeStyle = '#7dffd0';
      g.globalAlpha = 0.5;
      g.lineWidth = 1;
      g.setLineDash([5, 4]);
      g.beginPath();
      g.ellipse(240, 190, 190, 22, 0, Math.PI, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      g.globalAlpha = 1;
      for (const [x, y, s] of [[120, 168, 2.2], [240, 150, 2.8], [360, 168, 2.2]] as const) {
        ship(g, x, y, s, false);
        g.fillStyle = '#7dffd0';
        g.fillRect(x - 1, y - 2 * s, 2, 2);
      }
      break;
    }
    case 'titre': {
      g.fillStyle = '#000';
      g.fillRect(0, 0, CARD_W, CARD_H);
      break;
    }
  }
  // grain
  for (let k = 0; k < 900; k++) {
    g.fillStyle = `rgba(255,255,255,${r() * 0.05})`;
    g.fillRect(r() * CARD_W, r() * CARD_H, 1, 1);
  }
  if (text) {
    g.fillStyle = '#e8dcff';
    g.font = 'bold 26px monospace';
    g.textAlign = 'center';
    g.fillText(text, CARD_W / 2, CARD_H / 2 + 8);
    g.textAlign = 'left';
  }
}
