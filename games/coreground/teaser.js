// Décor animé de la page d'attente : rue de nuit en perspective, sol mouillé,
// immeubles à néons et feux arrière d'une voiture. Canvas 2D, sans dépendance.
(() => {
  const cv = document.getElementById('scene');
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1;

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener('resize', resize);
  resize();

  // Générateur pseudo-aléatoire stable pour que les immeubles ne changent pas.
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const neon = ['#ff3d7f', '#38e8ff', '#ffcc33', '#9d6bff'];
  const buildings = Array.from({ length: 70 }, (_, i) => ({
    side: i % 2 ? 1 : -1,
    z: rnd() * 60,
    w: 0.6 + rnd() * 1.2,
    h: 1.5 + rnd() * 5,
    sign: rnd() < 0.55 ? neon[(rnd() * neon.length) | 0] : null,
    signY: 0.3 + rnd() * 0.5,
    tone: 14 + rnd() * 14,
  }));
  const lamps = Array.from({ length: 14 }, (_, i) => ({ z: i * 4 }));

  const horizon = () => H * 0.52;
  // Projection simple : x monde, hauteur monde, profondeur z -> écran.
  function project(x, y, z) {
    const f = H * 0.9 / (z + 1.2);
    return { x: W / 2 + x * f, y: horizon() + (1.1 - y) * f * 0.55, s: f };
  }

  let t = 0, last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!reduce) t += dt;
    const speed = 9;
    const hz = horizon();

    // Ciel
    const sky = ctx.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, '#05050d'); sky.addColorStop(1, '#2a1240');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hz);
    // Halo de la ville à l'horizon
    const glow = ctx.createRadialGradient(W / 2, hz, 0, W / 2, hz, W * 0.6);
    glow.addColorStop(0, 'rgba(255,61,127,.35)'); glow.addColorStop(1, 'rgba(255,61,127,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, hz + 40);

    // Sol mouillé
    const ground = ctx.createLinearGradient(0, hz, 0, H);
    ground.addColorStop(0, '#120a1f'); ground.addColorStop(1, '#040409');
    ctx.fillStyle = ground; ctx.fillRect(0, hz, W, H - hz);

    // Immeubles (du plus loin au plus proche), avec reflets inversés sur le sol
    const sorted = buildings
      .map(b => ({ b, z: (b.z - t * speed) % 60 + (b.z - t * speed < 0 ? 60 : 0) }))
      .sort((a, b) => b.z - a.z);
    for (const { b, z } of sorted) {
      const x0 = b.side * (2.4 + (b.side > 0 ? 0 : b.w));
      const p0 = project(x0, 0, z), p1 = project(x0 + b.w, b.h, z);
      const left = Math.min(p0.x, p1.x), width = Math.abs(p1.x - p0.x);
      const top = p1.y, base = p0.y, height = base - top;
      const fog = Math.min(1, z / 60);
      ctx.globalAlpha = 1 - fog * 0.7;
      ctx.fillStyle = `rgb(${b.tone},${b.tone - 4},${b.tone + 14})`;
      ctx.fillRect(left, top, width, height);
      // Fenêtres
      ctx.fillStyle = 'rgba(255,214,150,.35)';
      const rows = Math.max(1, (b.h * 2) | 0), cols = Math.max(1, (b.w * 3) | 0);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if ((r * 7 + c * 3 + (b.tone | 0)) % 5 === 0) continue;
        ctx.fillRect(left + (c + 0.25) * width / cols, top + (r + 0.3) * height / rows, width / cols * 0.45, height / rows * 0.35);
      }
      if (b.sign) {
        const sy = top + height * (1 - b.signY);
        ctx.shadowColor = b.sign; ctx.shadowBlur = 18;
        ctx.fillStyle = b.sign;
        ctx.fillRect(left + width * 0.15, sy, width * 0.7, Math.max(2, height * 0.06));
        ctx.shadowBlur = 0;
        // Reflet sur le sol mouillé
        ctx.globalAlpha *= 0.25;
        ctx.fillRect(left + width * 0.15, base + (base - sy) * 0.5, width * 0.7, Math.max(2, height * 0.12));
      }
      ctx.globalAlpha = 1;
    }

    // Route
    const roadL0 = project(-2.2, 0, 60), roadR0 = project(2.2, 0, 60);
    const roadL1 = project(-2.2, 0, -1), roadR1 = project(2.2, 0, -1);
    ctx.fillStyle = 'rgba(10,8,20,.85)';
    ctx.beginPath();
    ctx.moveTo(roadL0.x, roadL0.y); ctx.lineTo(roadR0.x, roadR0.y);
    ctx.lineTo(roadR1.x, roadR1.y); ctx.lineTo(roadL1.x, roadL1.y);
    ctx.fill();

    // Marquage central en pointillés
    ctx.fillStyle = 'rgba(255,220,140,.8)';
    for (let i = 0; i < 30; i++) {
      const z = ((i * 2 - t * speed) % 60 + 60) % 60;
      const a = project(-0.05, 0, z), b = project(0.05, 0, z + 0.9);
      ctx.fillRect(a.x, b.y, Math.max(1, b.x - a.x), Math.max(1, a.y - b.y));
    }

    // Lampadaires et leur flaque de lumière
    for (const l of lamps) {
      const z = ((l.z - t * speed) % 56 + 56) % 56;
      for (const side of [-1, 1]) {
        const p = project(side * 2.6, 3.2, z), g = project(side * 1.6, 0, z);
        const r = Math.max(2, p.s * 0.08);
        ctx.fillStyle = 'rgba(56,232,255,.9)';
        ctx.shadowColor = '#38e8ff'; ctx.shadowBlur = 20;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.save(); ctx.translate(g.x, g.y); ctx.scale(1, 0.3);
        const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, p.s * 0.9);
        pool.addColorStop(0, 'rgba(56,232,255,.18)'); pool.addColorStop(1, 'rgba(56,232,255,0)');
        ctx.fillStyle = pool; ctx.beginPath(); ctx.arc(0, 0, p.s * 0.9, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // Voiture vue de dos (silhouette low-poly) avec feux arrière
    const sway = Math.sin(t * 0.8) * W * 0.03;
    const cx = W / 2 + sway, cy = H * 0.86, cw = Math.min(W * 0.34, 340), ch = cw * 0.34;
    // Néon sous caisse : halo elliptique sur le sol
    ctx.save();
    ctx.translate(cx, cy + ch * 0.05); ctx.scale(1, 0.22);
    const under = ctx.createRadialGradient(0, 0, 0, 0, 0, cw * 0.75);
    under.addColorStop(0, 'rgba(56,232,255,.55)'); under.addColorStop(1, 'rgba(56,232,255,0)');
    ctx.fillStyle = under; ctx.beginPath(); ctx.arc(0, 0, cw * 0.75, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Traînées des feux sur le sol mouillé, en dégradé
    for (const fx of [cx - cw * 0.35, cx + cw * 0.35]) {
      const tr = ctx.createLinearGradient(0, cy, 0, cy + ch * 1.1);
      tr.addColorStop(0, 'rgba(255,42,74,.35)'); tr.addColorStop(1, 'rgba(255,42,74,0)');
      ctx.fillStyle = tr; ctx.fillRect(fx - cw * 0.09, cy, cw * 0.18, ch * 1.1);
    }
    // Pneus
    ctx.fillStyle = '#050508';
    ctx.fillRect(cx - cw * 0.47, cy - ch * 0.12, cw * 0.14, ch * 0.2);
    ctx.fillRect(cx + cw * 0.33, cy - ch * 0.12, cw * 0.14, ch * 0.2);
    // Carrosserie, éclairée par la ville (haut rosé, bas sombre)
    const body = ctx.createLinearGradient(0, cy - ch, 0, cy);
    body.addColorStop(0, '#3a2350'); body.addColorStop(0.45, '#241a3c'); body.addColorStop(1, '#0d0c18');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(cx - cw * 0.5, cy);
    ctx.lineTo(cx - cw * 0.49, cy - ch * 0.55);
    ctx.lineTo(cx - cw * 0.3, cy - ch * 0.64);
    ctx.lineTo(cx - cw * 0.22, cy - ch);
    ctx.lineTo(cx + cw * 0.22, cy - ch);
    ctx.lineTo(cx + cw * 0.3, cy - ch * 0.64);
    ctx.lineTo(cx + cw * 0.49, cy - ch * 0.55);
    ctx.lineTo(cx + cw * 0.5, cy);
    ctx.closePath(); ctx.fill();
    // Lunette arrière avec reflet des néons
    const glass = ctx.createLinearGradient(cx - cw * 0.2, 0, cx + cw * 0.2, 0);
    glass.addColorStop(0, '#1b2a45'); glass.addColorStop(0.5, '#3b6b8a'); glass.addColorStop(1, '#1b2a45');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.moveTo(cx - cw * 0.26, cy - ch * 0.66); ctx.lineTo(cx - cw * 0.2, cy - ch * 0.94);
    ctx.lineTo(cx + cw * 0.2, cy - ch * 0.94); ctx.lineTo(cx + cw * 0.26, cy - ch * 0.66);
    ctx.closePath(); ctx.fill();
    // Liserés de lumière sur les arêtes
    ctx.strokeStyle = 'rgba(255,61,127,.8)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx - cw * 0.22, cy - ch); ctx.lineTo(cx + cw * 0.22, cy - ch); ctx.stroke();
    ctx.strokeStyle = 'rgba(56,232,255,.5)';
    ctx.beginPath(); ctx.moveTo(cx - cw * 0.49, cy - ch * 0.55); ctx.lineTo(cx + cw * 0.49, cy - ch * 0.55); ctx.stroke();
    // Aileron sur pieds
    ctx.fillStyle = '#1a1530';
    ctx.fillRect(cx - cw * 0.3, cy - ch * 0.72, cw * 0.025, ch * 0.12);
    ctx.fillRect(cx + cw * 0.275, cy - ch * 0.72, cw * 0.025, ch * 0.12);
    ctx.fillStyle = '#2c2148';
    ctx.fillRect(cx - cw * 0.44, cy - ch * 0.8, cw * 0.88, ch * 0.07);
    // Feux arrière
    ctx.shadowColor = '#ff2040'; ctx.shadowBlur = 24; ctx.fillStyle = '#ff2a4a';
    ctx.fillRect(cx - cw * 0.46, cy - ch * 0.46, cw * 0.22, ch * 0.1);
    ctx.fillRect(cx + cw * 0.24, cy - ch * 0.46, cw * 0.22, ch * 0.1);
    ctx.shadowBlur = 0;
    // Plaque
    ctx.fillStyle = '#d9dcef';
    ctx.fillRect(cx - cw * 0.08, cy - ch * 0.32, cw * 0.16, ch * 0.1);

    // Lignes de vitesse
    if (!reduce) {
      ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 1;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + t * 0.3;
        const r0 = W * 0.35 + ((t * 600 + i * 97) % (W * 0.4));
        ctx.beginPath();
        ctx.moveTo(W / 2 + Math.cos(a) * r0, hz + Math.sin(a) * r0 * 0.5);
        ctx.lineTo(W / 2 + Math.cos(a) * (r0 + 60), hz + Math.sin(a) * (r0 + 60) * 0.5);
        ctx.stroke();
      }
    }

    // Vignettage
    const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.75)');
    ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);

    if (!document.hidden) requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { last = performance.now(); requestAnimationFrame(frame); }
  });
  requestAnimationFrame(frame);
})();
