// Orbitale — jeu arcade Canvas 2D, sans dépendance.
(() => {
  'use strict';

  // ---------- Sauvegarde ----------
  const PREFIX = 'web-gamio:arcade:';
  const store = {
    get(k, d) {
      try { const v = localStorage.getItem(PREFIX + k); return v === null ? d : JSON.parse(v); } catch { return d; }
    },
    set(k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
  };

  // ---------- Outils ----------
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const easeOutBack = k => { const c1 = 1.70158, c3 = c1 + 1, m = k - 1; return 1 + c3 * m * m * m + c1 * m * m; };

  // ---------- Audio (WebAudio, démarre au premier geste) ----------
  const Sfx = {
    ac: null, master: null, muted: store.get('muted', false),
    ensure() {
      if (!this.ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ac = new AC();
        this.master = this.ac.createGain();
        this.master.gain.value = this.muted ? 0 : 0.32;
        this.master.connect(this.ac.destination);
      }
      if (this.ac.state === 'suspended') this.ac.resume().catch(() => {});
    },
    setMuted(m) {
      this.muted = m;
      store.set('muted', m);
      if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.32, this.ac.currentTime, 0.02);
    },
    tone(freq, dur, type = 'sine', vol = 0.3, slideTo = 0, delay = 0) {
      if (!this.ac || this.muted) return;
      const t = this.ac.currentTime + delay;
      const o = this.ac.createOscillator();
      const g = this.ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + dur + 0.05);
    },
    noise(dur, vol = 0.3, freq = 1200, delay = 0) {
      if (!this.ac || this.muted) return;
      const t = this.ac.currentTime + delay;
      const len = Math.floor(this.ac.sampleRate * dur);
      const buf = this.ac.createBuffer(1, len, this.ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ac.createBufferSource();
      src.buffer = buf;
      const f = this.ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(freq, t);
      f.frequency.exponentialRampToValueAtTime(120, t + dur);
      const g = this.ac.createGain();
      g.gain.value = vol;
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t);
    },
    shift(ring) { this.tone(260 + ring * 120, 0.09, 'triangle', 0.22, 380 + ring * 140); },
    spark(mult) {
      const base = 520 * Math.pow(1.06, mult);
      this.tone(base, 0.08, 'square', 0.1);
      this.tone(base * 1.5, 0.12, 'square', 0.08, 0, 0.05);
    },
    shield() { [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.18, 0, i * 0.06)); },
    hit() { this.noise(0.35, 0.5, 2400); this.tone(180, 0.4, 'sawtooth', 0.25, 40); },
    warn() { this.tone(880, 0.07, 'square', 0.07); },
    burn() { this.noise(0.6, 0.25, 900); },
    meteor() { this.tone(1200, 0.5, 'sine', 0.08, 200); },
    start() { [330, 440, 660].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.18, 0, i * 0.07)); },
    over() { [440, 330, 247, 165].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.2, 0, i * 0.13)); },
  };

  // ---------- Canvas & mise en page ----------
  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1, CX = 0, CY = 0, MAXR = 200, S = 1;
  const ringR = [0, 0, 0];
  const RING_K = [0.42, 0.68, 0.94];

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    const top = 92, bottom = 70; // place pour le HUD
    MAXR = Math.max(80, Math.min(W / 2 - 18, (H - top - bottom) / 2));
    CX = W / 2;
    CY = top + (H - top - bottom) / 2;
    S = MAXR / 200;
    for (let i = 0; i < 3; i++) ringR[i] = MAXR * RING_K[i];
    if (G) G.r = ringR[G.ring];
  }

  // Étoiles de fond (polaires, tournent lentement)
  const stars = Array.from({ length: 160 }, () => ({ a: rand(0, TAU), d: Math.sqrt(Math.random()), s: rand(0.4, 1.6), tw: rand(0, TAU) }));

  // ---------- État ----------
  let state = 'title'; // title | play | pause | dying | over
  let G = null;
  let best = store.get('best', 0);
  let trauma = 0, shakeT = 0, hitStop = 0, flash = 0, timeScale = 1;
  let particles = [], texts = [];
  let demoAng = 0;

  function newGame() {
    G = {
      t: 0, score: 0, mult: 1, shields: 3, ring: 1, r: ringR[1], ang: -Math.PI / 2,
      inv: 0, squash: 1, squashT: 1, tick: 0,
      debris: [], flares: [], meteors: [], sparks: [], pickups: [],
      nextDebris: 1.6, nextFlare: 15, nextMeteor: 35, nextSpark: 0.6, nextShield: 45,
      trail: [], dyingT: 0, lastWarn: 0,
    };
    particles = []; texts = [];
    trauma = 0; hitStop = 0; flash = 0; timeScale = 1;
  }

  // ---------- Difficulté ----------
  const playerSpeed = t => Math.min(2.6, 1.25 + t * 0.011);
  const debrisSpeed = t => 0.55 + Math.min(0.9, t * 0.007);
  const debrisInterval = t => Math.max(0.5, 1.8 - t * 0.014);
  const flareInterval = t => Math.max(2.6, 7 - t * 0.04);
  const flareWarn = t => Math.max(0.85, 1.4 - t * 0.005);
  const meteorInterval = t => Math.max(1.8, 5.5 - (t - 35) * 0.03);

  // ---------- Actions ----------
  function shift(dir) {
    if (state !== 'play') return;
    const nr = clamp(G.ring + dir, 0, 2);
    if (nr === G.ring) { G.squashT = 0.5; return; }
    G.ring = nr;
    G.squashT = 0;
    Sfx.shift(nr);
    burst(...playerPos(), 5, '#5ef2ff', 60, 0.25);
  }

  function playerPos() { return [CX + Math.cos(G.ang) * G.r, CY + Math.sin(G.ang) * G.r]; }
  function polar(a, r) { return [CX + Math.cos(a) * r, CY + Math.sin(a) * r]; }

  function addTrauma(v) { trauma = Math.min(1, trauma + v); }

  function burst(x, y, n, color, speed = 160, life = 0.6, size = 2.5) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(0.3, 1) * speed * S;
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.5, 1) * life, max: life, color, size: size * rand(0.6, 1.3) * Math.max(0.7, S) });
    }
  }

  function popText(x, y, txt, color) { texts.push({ x, y, txt, color, life: 0.9 }); }

  function hurt() {
    if (G.inv > 0 || state !== 'play') return;
    G.shields--;
    G.mult = 1;
    G.inv = 1.6;
    hitStop = 0.09;
    flash = 0.35;
    addTrauma(0.65);
    const [x, y] = playerPos();
    burst(x, y, 34, '#ff5e7a', 260, 0.8, 3);
    burst(x, y, 14, '#ffffff', 180, 0.4, 2);
    Sfx.hit();
    if (navigator.vibrate) try { navigator.vibrate(60); } catch { /* ignoré */ }
    if (G.shields <= 0) {
      state = 'dying';
      G.dyingT = 0;
      addTrauma(0.5);
      burst(x, y, 60, '#5ef2ff', 320, 1.2, 3);
    }
  }

  // ---------- Mise à jour ----------
  function spawnDebris() {
    const t = G.t;
    let ring = Math.floor(rand(0, 3));
    const a = G.ang + rand(0.75, 1.25) * Math.PI;
    // Jamais un mur de 3 débris au même angle (ils vont tous à la même vitesse).
    const blocked = [0, 1, 2].filter(k => G.debris.some(d => d.ring === k && Math.abs(angDiff(d.ang, a)) < 0.5));
    if (blocked.length >= 2 && !blocked.includes(ring)) ring = blocked[0];
    if (blocked.length >= 3) return;
    G.debris.push({ ring, ang: a, fade: 0, life: 0, rot: rand(0, TAU), spin: rand(-3, 3), shape: Array.from({ length: 7 }, () => rand(0.7, 1.15)) });
    // Plus tard : parfois une paire sur deux anneaux voisins
    if (t > 50 && Math.random() < 0.3 && blocked.length === 0) {
      const r2 = ring === 1 ? (Math.random() < 0.5 ? 0 : 2) : 1;
      G.debris.push({ ring: r2, ang: a + 0.05, fade: 0, life: 0, rot: rand(0, TAU), spin: rand(-3, 3), shape: Array.from({ length: 7 }, () => rand(0.7, 1.15)) });
    }
  }

  function spawnFlare() {
    const t = G.t;
    const rings = [];
    const first = Math.random() < 0.6 ? G.ring : Math.floor(rand(0, 3));
    rings.push(first);
    if (t > 70 && Math.random() < 0.4) {
      const others = [0, 1, 2].filter(k => k !== first);
      rings.push(others[Math.floor(rand(0, 2))]);
    }
    const warn = flareWarn(t);
    for (const ring of rings) if (!G.flares.some(f => f.ring === ring)) G.flares.push({ ring, t: 0, warn, burn: 0.7 });
  }

  function spawnMeteor() {
    // Annoncé par une ligne, puis tombe radialement vers l'étoile, devant la sonde.
    const a = G.ang + rand(0.6, 2.4);
    G.meteors.push({ ang: a, warn: 0.95, r: MAXR + 40 * S, speed: 300 * S, trail: [] });
  }

  function spawnSpark() {
    const ring = Math.floor(rand(0, 3));
    G.sparks.push({ ring, ang: G.ang + rand(1.4, 3.6), life: 7, t: 0 });
  }

  function update(dt) {
    shakeT += dt;
    trauma = Math.max(0, trauma - 1.4 * dt);
    flash = Math.max(0, flash - dt);
    updateFx(dt);

    if (state === 'title' || state === 'over') { demoAng += dt * 0.6; return; }
    if (state === 'pause') return;
    if (hitStop > 0) { hitStop -= dt; return; }

    if (state === 'dying') {
      G.dyingT += dt;
      timeScale = Math.max(0.15, 1 - G.dyingT * 1.5);
      dt *= timeScale;
      if (G.dyingT > 1.1) endGame();
    }

    G.t += dt;
    const t = G.t;

    // Sonde
    if (state === 'play') {
      G.ang += playerSpeed(t) * dt;
      G.r += (ringR[G.ring] - G.r) * (1 - Math.exp(-22 * dt));
      G.squashT = Math.min(1, G.squashT + dt / 0.22);
      G.inv = Math.max(0, G.inv - dt);
      G.tick += dt;
      while (G.tick >= 0.5) { G.tick -= 0.5; G.score += 1; }
      const [px, py] = playerPos();
      G.trail.push({ x: px, y: py });
      if (G.trail.length > 16) G.trail.shift();
    }

    // Apparitions
    if ((G.nextDebris -= dt) <= 0) { spawnDebris(); G.nextDebris = debrisInterval(t) * rand(0.8, 1.2); }
    if (t > 14 && (G.nextFlare -= dt) <= 0) { spawnFlare(); G.nextFlare = flareInterval(t) * rand(0.85, 1.2); }
    if (t > 35 && (G.nextMeteor -= dt) <= 0) { spawnMeteor(); G.nextMeteor = meteorInterval(t) * rand(0.8, 1.25); }
    if ((G.nextSpark -= dt) <= 0 && G.sparks.length < 2) { spawnSpark(); G.nextSpark = rand(1.2, 2.4); }
    if ((G.nextShield -= dt) <= 0) {
      G.nextShield = rand(35, 50);
      if (G.shields < 3) G.pickups.push({ ring: Math.floor(rand(0, 3)), ang: G.ang + rand(2, 3.5), life: 8, t: 0 });
    }

    const alive = state === 'play';
    const [px, py] = alive ? playerPos() : [0, 0];
    const hitR = 10 * S;

    // Débris (à contresens)
    const ds = debrisSpeed(t);
    for (const d of G.debris) {
      d.ang -= ds * dt;
      d.life += dt;
      d.fade = Math.min(1, d.fade + dt / 0.35);
      d.rot += d.spin * dt;
      if (alive && d.fade >= 1) {
        const [x, y] = polar(d.ang, ringR[d.ring]);
        if (Math.hypot(x - px, y - py) < hitR + 9 * S) { d.dead = true; burst(x, y, 16, '#c86bff', 200, 0.6); hurt(); }
      }
    }
    G.debris = G.debris.filter(d => !d.dead && d.life < 7);

    // Éruptions d'anneau
    for (const f of G.flares) {
      const prev = f.t;
      f.t += dt;
      if (f.t < f.warn) {
        const step = f.warn > 1 ? 0.2 : 0.15;
        if (Math.floor(prev / step) !== Math.floor(f.t / step)) Sfx.warn();
      } else if (prev < f.warn) {
        Sfx.burn();
        addTrauma(0.18);
      }
      if (alive && f.t >= f.warn && f.t < f.warn + f.burn) {
        if (Math.abs(G.r - ringR[f.ring]) < 10 * S) hurt();
      }
      if (f.t >= f.warn && Math.random() < 0.6) {
        const a = rand(0, TAU);
        const [x, y] = polar(a, ringR[f.ring]);
        particles.push({ x, y, vx: Math.cos(a) * 30 * S, vy: Math.sin(a) * 30 * S, life: 0.4, max: 0.4, color: '#ffae42', size: 2.5 * S });
      }
    }
    G.flares = G.flares.filter(f => f.t < f.warn + f.burn);

    // Météores radiaux
    for (const m of G.meteors) {
      if (m.warn > 0) {
        m.warn -= dt;
        if (m.warn <= 0) Sfx.meteor();
        continue;
      }
      m.r -= m.speed * dt;
      const [x, y] = polar(m.ang, m.r);
      m.trail.push({ x, y }); if (m.trail.length > 10) m.trail.shift();
      if (alive && Math.hypot(x - px, y - py) < hitR + 8 * S) { m.dead = true; hurt(); }
      if (m.r < MAXR * 0.17) { m.dead = true; burst(x, y, 12, '#ffae42', 120, 0.5); addTrauma(0.08); }
    }
    G.meteors = G.meteors.filter(m => !m.dead);

    // Étincelles
    for (const s of G.sparks) {
      s.t += dt;
      if (s.t > s.life) {
        s.dead = true;
        if (alive && G.mult > 1) { G.mult--; const [x, y] = polar(s.ang, ringR[s.ring]); popText(x, y, 'x' + G.mult, '#8b93c4'); }
        continue;
      }
      if (!alive) continue;
      const [x, y] = polar(s.ang, ringR[s.ring]);
      if (Math.hypot(x - px, y - py) < hitR + 10 * S) {
        s.dead = true;
        const gain = 10 * G.mult;
        G.score += gain;
        popText(x, y, '+' + gain, '#ffd75e');
        Sfx.spark(G.mult);
        G.mult = Math.min(8, G.mult + 1);
        burst(x, y, 14, '#ffd75e', 150, 0.5);
        addTrauma(0.06);
      }
    }
    G.sparks = G.sparks.filter(s => !s.dead);

    // Boucliers bonus
    for (const p of G.pickups) {
      p.t += dt;
      if (p.t > p.life) { p.dead = true; continue; }
      if (!alive) continue;
      const [x, y] = polar(p.ang, ringR[p.ring]);
      if (Math.hypot(x - px, y - py) < hitR + 12 * S) {
        p.dead = true;
        G.shields = Math.min(3, G.shields + 1);
        popText(x, y, 'BOUCLIER', '#6bff9e');
        burst(x, y, 22, '#6bff9e', 180, 0.6);
        Sfx.shield();
      }
    }
    G.pickups = G.pickups.filter(p => !p.dead);
  }

  function updateFx(dt) {
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2 * dt; p.vy *= 1 - 2 * dt; p.life -= dt; }
    particles = particles.filter(p => p.life > 0);
    if (particles.length > 600) particles.splice(0, particles.length - 600);
    for (const t of texts) { t.y -= 40 * dt; t.life -= dt; }
    texts = texts.filter(t => t.life > 0);
  }

  // ---------- Rendu ----------
  function heat() { return G && state !== 'title' ? clamp(G.t / 120, 0, 1) : 0.15; }

  function draw(now) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = '#070814';
    ctx.fillRect(0, 0, W, H);

    // Secousse (trauma²), via sinus superposés
    const sh = trauma * trauma;
    const ox = 14 * S * sh * (0.6 * Math.sin(shakeT * 37) + 0.4 * Math.sin(shakeT * 71 + 1.3));
    const oy = 10 * S * sh * (0.6 * Math.sin(shakeT * 43 + 2.1) + 0.4 * Math.sin(shakeT * 67));
    ctx.save();
    ctx.translate(ox, oy);

    const time = now / 1000;
    drawStars(time);
    drawCore(time);
    drawRings(time);
    if (G && state !== 'title' && state !== 'over') drawWorld(time);
    else drawDemo(time);
    drawFx();
    ctx.restore();

    if (flash > 0) {
      ctx.fillStyle = `rgba(255,80,110,${flash * 0.5})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (G && (state === 'play' || state === 'pause' || state === 'dying')) drawHud(time);
  }

  function drawStars(time) {
    const R = Math.hypot(W, H) / 2;
    for (const s of stars) {
      const a = s.a + time * 0.01;
      const x = CX + Math.cos(a) * s.d * R, y = CY + Math.sin(a) * s.d * R;
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 2 + s.tw);
      ctx.fillStyle = '#c8d0ff';
      ctx.fillRect(x, y, s.s, s.s);
    }
    ctx.globalAlpha = 1;
  }

  function drawCore(time) {
    const h = heat();
    const pulse = 1 + 0.06 * Math.sin(time * (3 + h * 6));
    const r = MAXR * 0.17 * pulse;
    const g = ctx.createRadialGradient(CX, CY, 0, CX, CY, r * 3);
    const c1 = `hsl(${45 - h * 40}, 100%, 70%)`;
    g.addColorStop(0, '#fffbe8');
    g.addColorStop(0.25, c1);
    g.addColorStop(0.45, `hsla(${30 - h * 30}, 100%, 50%, 0.35)`);
    g.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(CX, CY, r * 3, 0, TAU); ctx.fill();
  }

  function drawRings(time) {
    for (let i = 0; i < 3; i++) {
      const active = G && (state === 'play' || state === 'pause') && G.ring === i;
      ctx.strokeStyle = active ? 'rgba(94,242,255,0.45)' : 'rgba(140,160,255,0.18)';
      ctx.lineWidth = active ? 2 : 1.2;
      ctx.beginPath(); ctx.arc(CX, CY, ringR[i], 0, TAU); ctx.stroke();
    }
    if (!G || state === 'title' || state === 'over') return;
    for (const f of G.flares) {
      const R = ringR[f.ring];
      if (f.t < f.warn) {
        const k = f.t / f.warn;
        const on = Math.floor(f.t / (f.warn > 1 ? 0.2 : 0.15)) % 2 === 0;
        ctx.strokeStyle = `rgba(255,94,122,${on ? 0.85 : 0.35})`;
        ctx.lineWidth = 3 * S;
        ctx.setLineDash([8 * S, 8 * S]);
        ctx.lineDashOffset = -time * 40;
        ctx.beginPath(); ctx.arc(CX, CY, R, 0, TAU); ctx.stroke();
        ctx.setLineDash([]);
        // jauge de remplissage
        ctx.strokeStyle = 'rgba(255,174,66,0.5)';
        ctx.lineWidth = 6 * S;
        ctx.beginPath(); ctx.arc(CX, CY, R, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke();
      } else {
        const k = (f.t - f.warn) / f.burn;
        const w = (16 * S) * Math.sin(Math.min(1, k * 1.2) * Math.PI) + 4 * S;
        ctx.save();
        ctx.shadowColor = '#ff8a3d';
        ctx.shadowBlur = 24;
        ctx.strokeStyle = `rgba(255,${150 + 80 * (1 - k)},80,${0.9 - 0.5 * k})`;
        ctx.lineWidth = w;
        ctx.beginPath(); ctx.arc(CX, CY, R, 0, TAU); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,220,0.8)';
        ctx.lineWidth = w * 0.3;
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawRock(x, y, r, rot, shape, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#3a1d4f';
    ctx.strokeStyle = '#d07bff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    shape.forEach((k, i) => {
      const a = (i / shape.length) * TAU;
      const px = Math.cos(a) * r * k, py = Math.sin(a) * r * k;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    });
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawDiamond(x, y, r, rot, fill, glow) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.shadowColor = glow; ctx.shadowBlur = 14;
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.7, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.7, 0); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawShip(x, y, ang, sq, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang + Math.PI / 2); // tangente au cercle
    ctx.scale(1 / sq, sq);
    ctx.globalAlpha = alpha;
    ctx.shadowColor = '#5ef2ff'; ctx.shadowBlur = 16;
    ctx.fillStyle = '#e8feff';
    const s = 11 * S;
    ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * 0.8, s * 0.75); ctx.lineTo(-s * 0.4, 0); ctx.lineTo(-s * 0.8, -s * 0.75); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawWorld(time) {
    // Avertissements météores
    for (const m of G.meteors) {
      if (m.warn > 0) {
        const on = Math.floor(m.warn / 0.12) % 2 === 0;
        const [x1, y1] = polar(m.ang, MAXR * 0.2), [x2, y2] = polar(m.ang, MAXR + 30 * S);
        ctx.strokeStyle = `rgba(255,94,122,${on ? 0.7 : 0.25})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = `rgba(255,94,122,${on ? 0.9 : 0.4})`;
        ctx.font = `bold ${Math.round(18 * Math.max(0.8, S))}px system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const [wx, wy] = polar(m.ang, MAXR + 20 * S);
        ctx.fillText('!', wx, wy);
      } else {
        m.trail.forEach((p, i) => {
          ctx.globalAlpha = i / m.trail.length * 0.6;
          ctx.fillStyle = '#ffae42';
          ctx.beginPath(); ctx.arc(p.x, p.y, 6 * S * i / m.trail.length, 0, TAU); ctx.fill();
        });
        ctx.globalAlpha = 1;
        const [x, y] = polar(m.ang, m.r);
        ctx.save(); ctx.shadowColor = '#ff8a3d'; ctx.shadowBlur = 18;
        ctx.fillStyle = '#ffe0a8'; ctx.beginPath(); ctx.arc(x, y, 7 * S, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }

    for (const s of G.sparks) {
      const [x, y] = polar(s.ang, ringR[s.ring]);
      const left = s.life - s.t;
      const blink = left < 2 ? (Math.floor(left * 8) % 2 ? 0.35 : 1) : 1;
      const k = Math.min(1, s.t / 0.25);
      ctx.globalAlpha = blink;
      drawDiamond(x, y, 9 * S * easeOutBack(k), time * 2, '#ffd75e', '#ffd75e');
      ctx.globalAlpha = 1;
    }

    for (const p of G.pickups) {
      const [x, y] = polar(p.ang, ringR[p.ring]);
      const left = p.life - p.t;
      ctx.globalAlpha = left < 2 ? (Math.floor(left * 8) % 2 ? 0.35 : 1) : 1;
      ctx.save(); ctx.shadowColor = '#6bff9e'; ctx.shadowBlur = 16;
      ctx.strokeStyle = '#6bff9e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, 10 * S * (1 + 0.1 * Math.sin(time * 6)), 0, TAU); ctx.stroke();
      ctx.fillStyle = '#6bff9e';
      ctx.font = `bold ${Math.round(12 * Math.max(0.8, S))}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('+', x, y + 1);
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    for (const d of G.debris) {
      const [x, y] = polar(d.ang, ringR[d.ring]);
      const sc = d.fade < 1 ? 0.4 + 0.6 * d.fade : 1;
      drawRock(x, y, 10 * S * sc, d.rot, d.shape, d.fade < 1 ? 0.35 + 0.4 * d.fade : 1);
    }

    if (state === 'play' || state === 'pause') {
      // Traînée
      for (let i = 0; i < G.trail.length; i++) {
        const p = G.trail[i], k = i / G.trail.length;
        ctx.globalAlpha = k * 0.5;
        ctx.fillStyle = '#5ef2ff';
        ctx.beginPath(); ctx.arc(p.x, p.y, 5 * S * k, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
      const [x, y] = playerPos();
      const k = G.squashT;
      const sq = k < 1 ? 1 + 0.35 * (1 - easeOutBack(k)) : 1;
      const alpha = G.inv > 0 ? (Math.floor(G.inv * 12) % 2 ? 0.3 : 1) : 1;
      drawShip(x, y, G.ang, sq, alpha);
      if (G.inv > 0) {
        ctx.strokeStyle = `rgba(94,242,255,${G.inv / 1.6 * 0.6})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y, 16 * S, 0, TAU); ctx.stroke();
      }
    }
  }

  function drawDemo(time) {
    // Écran titre : la sonde tourne seule et change d'anneau.
    const r = ringR[[1, 2, 1, 0][Math.floor(time / 1.4) % 4]];
    const a = demoAng * 2.2;
    for (let i = 0; i < 3; i++) {
      const [x, y] = polar(-time * 0.7 + i * 2.1, ringR[i]);
      drawRock(x, y, 10 * S, time + i, [1, 0.8, 1.1, 0.9, 1, 0.85, 1.05], 0.8);
    }
    const [sx, sy] = polar(time * 0.3 + 1, ringR[2]);
    drawDiamond(sx, sy, 9 * S, time * 2, '#ffd75e', '#ffd75e');
    drawShip(CX + Math.cos(a) * r, CY + Math.sin(a) * r, a, 1, 1);
  }

  function drawFx() {
    for (const p of particles) {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const t of texts) {
      const k = 1 - t.life / 0.9;
      const sc = k < 0.25 ? easeOutBack(k / 0.25) : 1;
      ctx.globalAlpha = clamp(t.life / 0.4, 0, 1);
      ctx.fillStyle = t.color;
      ctx.font = `bold ${Math.round(16 * Math.max(0.85, S) * sc)}px system-ui, sans-serif`;
      ctx.fillText(t.txt, t.x, t.y - 14 * S);
    }
    ctx.globalAlpha = 1;
  }

  let shownScore = 0;
  function drawHud(time) {
    shownScore += (G.score - shownScore) * 0.2;
    if (Math.abs(G.score - shownScore) < 0.5) shownScore = G.score;
    const top = Math.max(10, 0) + 52;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e8ecff';
    ctx.font = `800 ${W < 420 ? 30 : 36}px system-ui, sans-serif`;
    ctx.fillText(String(Math.round(shownScore)), W / 2, top);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#8b93c4';
    ctx.fillText(`record ${Math.max(best, G.score)}`, W / 2, top + 24);

    // Multiplicateur
    if (G.mult > 1) {
      ctx.fillStyle = '#ffd75e';
      ctx.font = `800 ${20 + G.mult}px system-ui, sans-serif`;
      ctx.fillText('x' + G.mult, W / 2 + (W < 420 ? 80 : 100), top);
    }

    // Boucliers
    const by = H - 34;
    for (let i = 0; i < 3; i++) {
      const x = W / 2 + (i - 1) * 30;
      ctx.strokeStyle = i < G.shields ? '#5ef2ff' : 'rgba(140,160,255,0.25)';
      ctx.fillStyle = i < G.shields ? 'rgba(94,242,255,0.25)' : 'transparent';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, by - 10); ctx.lineTo(x + 9, by - 5); ctx.lineTo(x + 7, by + 6); ctx.lineTo(x, by + 11); ctx.lineTo(x - 7, by + 6); ctx.lineTo(x - 9, by - 5); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // Indications tactiles (premières secondes)
    if (isTouch && G.t < 6 && state === 'play') {
      ctx.globalAlpha = clamp(1 - (G.t - 4) / 2, 0, 1) * 0.7;
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillStyle = '#c4cbf0';
      ctx.textAlign = 'left'; ctx.fillText('◀ intérieur', 16, H - 34);
      ctx.textAlign = 'right'; ctx.fillText('extérieur ▶', W - 16, H - 34);
      ctx.globalAlpha = 1;
    }
  }

  // ---------- Écrans ----------
  const $ = id => document.getElementById(id);
  const overlay = $('overlay');
  const screens = { title: $('scr-title'), pause: $('scr-pause'), over: $('scr-over') };
  const btnPause = $('btn-pause'), btnMute = $('btn-mute');

  function show(name) {
    overlay.hidden = !name;
    for (const [k, el] of Object.entries(screens)) el.hidden = k !== name;
    btnPause.hidden = !(state === 'play');
    const focusBtn = name && screens[name].querySelector('.btn.big');
    if (focusBtn && !isTouch) focusBtn.focus({ preventScroll: true });
  }

  function startGame() {
    Sfx.ensure();
    newGame();
    shownScore = 0;
    state = 'play';
    show(null);
    Sfx.start();
  }

  function pause() {
    if (state !== 'play') return;
    state = 'pause';
    show('pause');
  }

  function resume() {
    if (state !== 'pause') return;
    Sfx.ensure();
    state = 'play';
    show(null);
  }

  function endGame() {
    state = 'over';
    timeScale = 1;
    const record = G.score > best;
    if (record) { best = G.score; store.set('best', best); }
    $('final-score').textContent = G.score;
    $('best-over').textContent = best;
    $('final-time').textContent = Math.floor(G.t);
    $('new-record').hidden = !record;
    Sfx.over();
    show('over');
  }

  function updateMuteBtn() {
    btnMute.textContent = Sfx.muted ? '🔇' : '🔊';
    btnMute.setAttribute('aria-label', Sfx.muted ? 'Activer le son' : 'Couper le son');
  }

  // ---------- Entrées ----------
  let isTouch = matchMedia('(pointer: coarse)').matches;

  window.addEventListener('keydown', e => {
    const k = e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
    if (e.repeat && state === 'play') return;
    if (k === 'm' || k === 'M') { Sfx.ensure(); Sfx.setMuted(!Sfx.muted); updateMuteBtn(); return; }
    if (state === 'play') {
      if (k === 'ArrowUp' || k === 'ArrowRight' || k === 'w' || k === 'W' || k === 'd' || k === 'D' || k === 'z' || k === 'Z') shift(1);
      else if (k === 'ArrowDown' || k === 'ArrowLeft' || k === 's' || k === 'S' || k === 'a' || k === 'A' || k === 'q' || k === 'Q') shift(-1);
      else if (k === 'Escape' || k === 'p' || k === 'P') pause();
    } else if (state === 'pause') {
      if (k === 'Escape' || k === 'p' || k === 'P') resume();
    } else if (state === 'title' || state === 'over') {
      if ((k === 'Enter' || k === ' ') && document.activeElement?.tagName !== 'BUTTON') startGame();
    }
  });

  cv.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (e.pointerType === 'touch') isTouch = true;
    Sfx.ensure();
    if (state === 'play') shift(e.clientX < W / 2 ? -1 : 1);
  });

  $('btn-play').addEventListener('click', startGame);
  $('btn-again').addEventListener('click', startGame);
  $('btn-resume').addEventListener('click', resume);
  $('btn-restart').addEventListener('click', startGame);
  btnPause.addEventListener('click', e => { e.currentTarget.blur(); pause(); });
  btnMute.addEventListener('click', e => { e.currentTarget.blur(); Sfx.ensure(); Sfx.setMuted(!Sfx.muted); updateMuteBtn(); });

  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('blur', pause);
  window.addEventListener('resize', resize);

  // ---------- Boucle ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw(now);
    requestAnimationFrame(frame);
  }

  resize();
  updateMuteBtn();
  $('best-title').textContent = best;
  show('title');
  requestAnimationFrame(frame);

  // Accès lecture seule pour les tests automatisés.
  window.__orbitale = { get state() { return state; }, get game() { return G; } };
})();
