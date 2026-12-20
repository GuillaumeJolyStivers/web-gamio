// Texture de détail de la carrosserie, peinte en code dans l'espace (u, v) du
// maillage : vitres, montants, joints de portes, poignées, calandre, ombrage du
// bas de caisse. Comme sur les jeux PS2, une grande partie du détail est dans la
// texture. Une seconde texture porte rugosité (canal G) et métal (canal B).
// Plus tard, les vinyles et stickers seront peints dans ce même espace.

import * as THREE from 'three';
import { C, type BodyGeometry } from './bodyGeometry';
import type { CarDesign } from './design';

const W = 512;   // axe u (tour de la section)
const H = 1024;  // axe v (longueur)

interface Painter {
  /** Rectangle en coordonnées (u0..u1, z0..z1). */
  rect(u0: number, u1: number, z0: number, z1: number, style: string): void;
  /** Trait de joint à la position z, entre u0 et u1. */
  seamZ(z: number, u0: number, u1: number, style?: string, width?: number): void;
  /** Trait de joint le long de la voiture, à la hauteur u. */
  seamU(u: number, z0: number, z1: number, style?: string, width?: number): void;
}

function makePainter(g: CanvasRenderingContext2D, body: BodyGeometry): Painter {
  const X = (u: number) => u * W;
  const Y = (z: number) => (1 - body.vOfZ(z)) * H; // flipY : v = 1 en haut du canvas
  return {
    rect(u0, u1, z0, z1, style) {
      g.fillStyle = style;
      const y0 = Y(z1), y1 = Y(z0);
      g.fillRect(X(u0), y0, X(u1) - X(u0), y1 - y0);
    },
    seamZ(z, u0, u1, style = 'rgba(0,0,0,0.55)', width = 2) {
      g.fillStyle = style;
      g.fillRect(X(u0), Y(z) - width / 2, X(u1) - X(u0), width);
    },
    seamU(u, z0, z1, style = 'rgba(0,0,0,0.5)', width = 2) {
      g.fillStyle = style;
      g.fillRect(X(u) - width / 2, Y(z1), width, Y(z0) - Y(z1));
    },
  };
}

export interface BodyTextures {
  map: THREE.CanvasTexture;
  surface: THREE.CanvasTexture;
  /** Repeint la carrosserie dans une nouvelle couleur. */
  repaint(color: THREE.ColorRepresentation): void;
}

export function createBodyTextures(d: CarDesign, body: BodyGeometry, paint: THREE.ColorRepresentation): BodyTextures {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = W;
  colorCanvas.height = H;
  const surfCanvas = document.createElement('canvas');
  surfCanvas.width = W;
  surfCanvas.height = H;
  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const surface = new THREE.CanvasTexture(surfCanvas);
  surface.anisotropy = 8;

  const u = (i: number) => body.uOfControl(i);
  const zF = d.length / 2, zR = -d.length / 2;
  const GLASS = '#070a12';
  const TRIM = '#0c0c0f';

  // Zones vitrées (communes à la couleur et à la surface).
  const sideGlassFront = d.windshieldBase - 0.08;
  const sideGlassRear = d.rearWindowBase + 0.42;
  const glassZones = (p: Painter, glass: string, frame: string) => {
    const f = 0.006; // épaisseur du joint en u
    // Vitre latérale avec joint noir.
    p.rect(u(C.glassBase) - f, u(C.glassTop) + f, sideGlassRear - 0.03, sideGlassFront + 0.03, frame);
    p.rect(u(C.glassBase) + f, u(C.glassTop) - f, sideGlassRear, sideGlassFront, glass);
    // Montant B (noir brillant).
    p.rect(u(C.glassBase), u(C.glassTop), d.bPillar - 0.05, d.bPillar + 0.05, frame);
    // Pare-brise.
    p.rect(u(C.roofEdge) - 0.035, 1, d.windshieldTop - 0.02, d.windshieldBase + 0.03, frame);
    p.rect(u(C.roofEdge) - 0.02, 1, d.windshieldTop, d.windshieldBase, glass);
    // Lunette arrière.
    p.rect(u(C.roofEdge) - 0.035, 1, d.rearWindowBase - 0.03, d.rearWindowTop + 0.02, frame);
    p.rect(u(C.roofEdge) - 0.02, 1, d.rearWindowBase, d.rearWindowTop, glass);
  };

  const drawSurface = () => {
    const g = surfCanvas.getContext('2d')!;
    const p = makePainter(g, body);
    // R = vernis, G = rugosité, B = métal.
    g.fillStyle = 'rgb(255,85,150)';
    g.fillRect(0, 0, W, H);
    p.rect(0, u(C.rocker), zR, zF, 'rgb(0,225,10)');
    p.rect(0, u(C.rocker) + 0.03, zF - 0.13, zF + 0.1, 'rgb(0,150,60)');
    glassZones(p, 'rgb(255,6,0)', 'rgb(40,70,0)');
    surface.needsUpdate = true;
  };

  const drawColor = (paintColor: THREE.Color) => {
    const g = colorCanvas.getContext('2d')!;
    const p = makePainter(g, body);
    const css = '#' + paintColor.getHexString();
    g.fillStyle = css;
    g.fillRect(0, 0, W, H);

    // Ombrage peint (comme les textures « bakées » de l'époque) : bas de caisse
    // plus sombre, reflet clair sur l'épaule.
    const shade = g.createLinearGradient(u(C.rocker) * W, 0, u(C.sideMid) * W, 0);
    shade.addColorStop(0, 'rgba(0,0,0,0.45)');
    shade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = shade;
    g.fillRect(u(C.rocker) * W, 0, (u(C.sideMid) - u(C.rocker)) * W, H);
    const sheen = g.createLinearGradient(u(C.sideMid) * W, 0, u(C.belt) * W, 0);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.8, 'rgba(255,255,255,0.12)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.02)');
    g.fillStyle = sheen;
    g.fillRect(u(C.sideMid) * W, 0, (u(C.belt) - u(C.sideMid)) * W, H);

    // Dessous, passages de roues, bas de caisse.
    p.rect(0, u(C.archLip), zR, zF, '#060608');
    // Bas de caisse sombre entre les roues seulement (les ailes restent peintes).
    const archR = d.wheelRadius + 0.1;
    p.rect(u(C.archLip), u(C.rocker), d.rearAxle + archR, d.frontAxle - archR, '#141519');
    p.seamU(u(C.rocker) + 0.004, zR + 0.4, zF - 0.4, 'rgba(0,0,0,0.6)', 3);

    // Calandre et prise d'air avant (bas du nez), diffuseur arrière.
    p.rect(0, u(C.rocker) + 0.035, zF - 0.13, zF + 0.1, '#0a0a0c');
    g.save();
    g.strokeStyle = 'rgba(80,84,96,0.55)';
    g.lineWidth = 1.5;
    const gx0 = 0, gx1 = (u(C.rocker) + 0.035) * W;
    const gy0 = (1 - body.vOfZ(zF + 0.1)) * H, gy1 = (1 - body.vOfZ(zF - 0.13)) * H;
    g.beginPath();
    g.rect(gx0, gy0, gx1 - gx0, gy1 - gy0);
    g.clip();
    for (let t = -gy1; t < gx1 + gy1; t += 7) {
      g.moveTo(t, gy0);
      g.lineTo(t + (gy1 - gy0), gy1);
      g.moveTo(t + (gy1 - gy0), gy0);
      g.lineTo(t, gy1);
    }
    g.stroke();
    g.restore();
    p.rect(0, u(C.archLip) + 0.02, zR - 0.1, zR + 0.09, '#09090b');

    // Joints de carrosserie.
    p.seamZ(d.doorFront, u(C.rocker) + 0.01, u(C.glassBase));
    p.seamZ(d.doorRear, u(C.rocker) + 0.01, u(C.glassBase));
    p.seamZ(d.windshieldBase + 0.06, u(C.belt) - 0.01, 1);        // bas du capot
    p.seamZ(zF - 0.38, u(C.shoulder), 1);                          // avant du capot
    p.seamU(u(C.belt) + 0.02, d.windshieldBase + 0.06, zF - 0.38);  // côtés du capot
    p.seamZ(zF - 0.4, u(C.rocker) + 0.01, u(C.shoulder));          // pare-chocs avant
    p.seamZ(zR + 0.36, u(C.rocker) + 0.01, u(C.shoulder));         // pare-chocs arrière
    p.seamZ(zR + 0.3, u(C.shoulder), 1);                            // hayon
    // Poignée de porte et trappe à carburant.
    p.rect(u(C.shoulder) - 0.02, u(C.shoulder) - 0.005, d.doorRear + 0.08, d.doorRear + 0.2, '#1a1b20');
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.beginPath();
    g.ellipse(u(C.sideMid) * W + 14, (1 - body.vOfZ(d.rearAxle + 0.05)) * H, 9, 11, 0, 0, Math.PI * 2);
    g.lineWidth = 2;
    g.strokeStyle = 'rgba(0,0,0,0.55)';
    g.stroke();

    // Vitrage.
    glassZones(p, GLASS, TRIM);
    // Léger reflet bleuté sur le pare-brise (lisible même sans environnement).
    g.save();
    g.globalCompositeOperation = 'lighter';
    p.rect(u(C.roofEdge) - 0.02, 1, d.windshieldTop, d.windshieldBase, 'rgba(70,90,130,0.12)');
    g.restore();

    map.needsUpdate = true;
  };

  drawSurface();
  drawColor(new THREE.Color(paint));
  return { map, surface, repaint: (c) => drawColor(new THREE.Color(c)) };
}
