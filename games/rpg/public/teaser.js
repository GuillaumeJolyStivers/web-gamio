// Décor animé de la page d'attente, en pixel art basse résolution agrandi :
// ciel de nuit, îles de l'archipel, mer, brume qui dérive, lanternes qui vacillent
// et lucioles. Canvas 2D, sans dépendance.
(() => {
  const cv = document.getElementById('scene');
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PX = 4; // taille d'un pixel du décor à l'écran
  let w = 0, h = 0;

  function resize() {
    w = Math.ceil(innerWidth / PX); h = Math.ceil(innerHeight / PX);
    cv.width = w; cv.height = h;
    ctx.imageSmoothingEnabled = false;
  }
  addEventListener('resize', resize);
  resize();

  // Générateur pseudo-aléatoire stable.
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const stars = Array.from({ length: 140 }, () => ({ x: rnd(), y: rnd() * 0.5, p: rnd() * 6 }));
  const flies = Array.from({ length: 26 }, () => ({ x: rnd(), y: 0.55 + rnd() * 0.4, p: rnd() * 6, s: 0.3 + rnd() * 0.7 }));
  const mists = Array.from({ length: 9 }, () => ({ x: rnd(), y: 0.45 + rnd() * 0.45, r: 0.12 + rnd() * 0.2, s: 0.004 + rnd() * 0.01 }));

  // Silhouettes d'îles : hauteur en fonction de x (bruit simple).
  function ridge(x, base, amp, f, o) {
    return base - amp * (0.5 + 0.5 * Math.sin(x * f + o) * Math.cos(x * f * 0.37 + o * 2));
  }

  // Tramage ordonné 4x4 pour les dégradés « 32 bits ».
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const dither = (x, y, v) => v * 16 > bayer[(y & 3) * 4 + (x & 3)];

  function lantern(x, y, t, ph) {
    const flick = 0.75 + 0.25 * Math.sin(t * 7 + ph) * Math.sin(t * 3.1 + ph * 2);
    const r = 14 * flick;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy) / r;
      if (d > 1) continue;
      if (dither(x + dx, y + dy, (1 - d) * 0.55)) {
        ctx.fillStyle = 'rgba(255,200,90,.22)';
        ctx.fillRect(x + dx, y + dy, 1, 1);
      }
    }
    ctx.fillStyle = '#3a2a1c'; ctx.fillRect(x, y + 2, 1, 10);       // poteau
    ctx.fillStyle = '#5b3d22'; ctx.fillRect(x - 2, y - 2, 5, 1);     // chapeau
    ctx.fillStyle = flick > 0.8 ? '#fff1b8' : '#ffc85a';
    ctx.fillRect(x - 1, y - 1, 3, 3);                                // flamme
  }

  let t = 0, last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!reduce) t += dt;

    // Ciel en bandes tramées
    const skyCols = ['#070a18', '#0b1230', '#121a42', '#1d2552', '#2b2d5e', '#3d3466'];
    const skyH = Math.floor(h * 0.62);
    for (let y = 0; y < skyH; y++) {
      const v = (y / skyH) * (skyCols.length - 1), i = Math.floor(v), f = v - i;
      for (let x = 0; x < w; x++) {
        ctx.fillStyle = skyCols[Math.min(skyCols.length - 1, i + (dither(x, y, f) ? 1 : 0))];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    // Étoiles qui scintillent
    for (const s of stars) {
      if (Math.sin(t * 2 + s.p * 5) > -0.3) {
        ctx.fillStyle = Math.sin(t * 3 + s.p) > 0.7 ? '#ffffff' : '#9fb0d8';
        ctx.fillRect((s.x * w) | 0, (s.y * h) | 0, 1, 1);
      }
    }
    // Lune
    const mx = (w * 0.78) | 0, my = (h * 0.16) | 0;
    for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) {
      const d = Math.hypot(dx, dy);
      if (d <= 7 && Math.hypot(dx + 3, dy - 2) > 6) { ctx.fillStyle = d > 6 ? '#c9c2a8' : '#f2ecd4'; ctx.fillRect(mx + dx, my + dy, 1, 1); }
    }

    // Îles lointaines puis proches
    const sea = Math.floor(h * 0.62);
    const layers = [
      { col: '#252a52', base: sea, amp: h * 0.12, f: 0.05, o: 1, drift: 0.6 },
      { col: '#1a1d3d', base: sea + 2, amp: h * 0.18, f: 0.03, o: 4, drift: 1.2 },
    ];
    for (const L of layers) {
      ctx.fillStyle = L.col;
      for (let x = 0; x < w; x++) {
        const top = Math.floor(ridge(x + t * L.drift, L.base, L.amp, L.f, L.o));
        if (top < L.base) ctx.fillRect(x, top, 1, L.base - top);
      }
    }

    // Mer avec reflets tramés
    const seaCols = ['#141a38', '#0f1430', '#0b1026', '#080c1d'];
    for (let y = sea; y < h; y++) {
      const v = ((y - sea) / (h - sea)) * (seaCols.length - 1), i = Math.floor(v), f = v - i;
      for (let x = 0; x < w; x++) {
        ctx.fillStyle = seaCols[Math.min(seaCols.length - 1, i + (dither(x, y, f) ? 1 : 0))];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    // Reflet de lune ondulant
    for (let y = sea + 1; y < h; y += 2) {
      const off = Math.round(Math.sin(y * 0.7 + t * 2) * 2);
      const len = Math.max(1, 6 - ((y - sea) / 8) | 0);
      ctx.fillStyle = 'rgba(242,236,212,.35)';
      ctx.fillRect(mx - len + off, y, len * 2, 1);
    }

    // Île du premier plan avec village et lanternes
    const isleTop = (x) => Math.floor(h * 0.8 - 18 * Math.exp(-Math.pow((x - w * 0.3) / (w * 0.22), 2)));
    ctx.fillStyle = '#0d1022';
    for (let x = 0; x < w * 0.62; x++) { const top = isleTop(x); ctx.fillRect(x, top, 1, h - top); }
    // Maisons
    const houses = [0.16, 0.24, 0.33, 0.41];
    houses.forEach((hx, i) => {
      const x = (w * hx) | 0, y = isleTop(x);
      ctx.fillStyle = '#151933'; ctx.fillRect(x - 4, y - 8, 9, 8);
      ctx.fillStyle = '#20264a';
      for (let k = 0; k < 5; k++) ctx.fillRect(x - 5 + k, y - 9 - k, 11 - 2 * k, 1);
      const lit = Math.sin(t * 0.5 + i * 2) > -0.6;
      ctx.fillStyle = lit ? '#ffcf6e' : '#3a3350'; ctx.fillRect(x - 1, y - 5, 2, 2);
    });
    // Lanternes
    [0.1, 0.28, 0.47, 0.56].forEach((lx, i) => {
      const x = (w * lx) | 0; lantern(x, isleTop(x) - 13, t, i * 1.7);
    });
    // Grande Lanterne éteinte sur l'îlot de droite (l'objectif du jeu)
    const tx = (w * 0.82) | 0, tb = Math.floor(h * 0.78);
    ctx.fillStyle = '#0d1022';
    for (let x = tx - 16; x <= tx + 16; x++) {
      const top = tb - Math.floor(6 * (1 - Math.abs(x - tx) / 16));
      ctx.fillRect(x, top, 1, h - top);
    }
    ctx.fillStyle = '#151933'; ctx.fillRect(tx - 3, tb - 30, 7, 26);
    ctx.fillStyle = '#20264a'; ctx.fillRect(tx - 5, tb - 34, 11, 4);
    ctx.fillStyle = Math.sin(t * 1.3) > 0.85 ? '#7fd0e6' : '#2e4a63'; ctx.fillRect(tx - 1, tb - 32, 3, 2);

    // Brume qui dérive (taches tramées)
    for (const m of mists) {
      const cx = (((m.x + t * m.s) % 1.3) - 0.15) * w, cy = m.y * h, r = m.r * w;
      for (let y = Math.max(0, (cy - r * 0.3) | 0); y < Math.min(h, cy + r * 0.3); y++) {
        for (let x = Math.max(0, (cx - r) | 0); x < Math.min(w, cx + r); x++) {
          const d = Math.hypot((x - cx) / r, (y - cy) / (r * 0.3));
          if (d < 1 && dither(x, y, (1 - d) * 0.45)) { ctx.fillStyle = 'rgba(159,214,232,.16)'; ctx.fillRect(x, y, 1, 1); }
        }
      }
    }

    // Lucioles
    for (const f of flies) {
      const x = ((f.x * w + Math.sin(t * f.s + f.p) * 8) | 0), y = ((f.y * h + Math.cos(t * f.s * 1.3 + f.p) * 5) | 0);
      if (Math.sin(t * 2.5 + f.p * 3) > 0) { ctx.fillStyle = '#e8ff9a'; ctx.fillRect(x, y, 1, 1); }
    }

    if (!document.hidden) requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { last = performance.now(); requestAnimationFrame(frame); }
  });
  requestAnimationFrame(frame);
})();
