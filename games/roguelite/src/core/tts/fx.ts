// Lecture d'une réplique sur le bus « voix » avec les effets du personnage (Web Audio).
import type { VoiceFx } from './types';

let irCache: AudioBuffer | null = null;
function impulse(ctx: BaseAudioContext) {
  if (irCache && irCache.sampleRate === ctx.sampleRate) return irCache;
  const len = Math.floor(ctx.sampleRate * 2.4);
  const b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
  }
  irCache = b;
  return b;
}

function shaper(ctx: BaseAudioContext, k: number) {
  const s = ctx.createWaveShaper();
  const n = 1024;
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    c[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
  }
  s.curve = c;
  return s;
}

export interface Playing {
  done: Promise<void>;
  stop(): void;
}

/** Joue un tampon avec les effets ; `rate` = vitesse de lecture (sert au décalage de hauteur). */
export function playVoice(ctx: AudioContext, dest: AudioNode, buf: AudioBuffer, fx: VoiceFx = {}, rate = 1, volume = 1): Playing {
  const t = ctx.currentTime + 0.02;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = rate;
  let node: AudioNode = src;
  const nodes: AudioNode[] = [src];
  const chain = (n: AudioNode) => {
    node.connect(n);
    node = n;
    nodes.push(n);
  };
  if (fx.bass) {
    const ls = ctx.createBiquadFilter();
    ls.type = 'lowshelf';
    ls.frequency.value = 180;
    ls.gain.value = 9 * fx.bass;
    chain(ls);
  }
  if (fx.radio) {
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 250 + 350 * fx.radio;
    chain(hp);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5200 - 2000 * fx.radio;
    chain(lp);
    chain(shaper(ctx, 2 + 18 * fx.radio));
  }
  if (fx.metal) {
    // filtre en peigne : son direct + retard court réinjecté
    const sum = ctx.createGain();
    const d = ctx.createDelay(0.05);
    d.delayTime.value = 0.0045;
    const fb = ctx.createGain();
    fb.gain.value = 0.35 + 0.4 * fx.metal;
    node.connect(sum);
    node.connect(d);
    d.connect(fb);
    fb.connect(d);
    d.connect(sum);
    nodes.push(sum, d, fb);
    node = sum;
  }
  if (fx.robot) {
    // modulation en anneau mélangée au son direct
    const dry = ctx.createGain();
    dry.gain.value = 1 - 0.6 * fx.robot;
    const ring = ctx.createGain();
    ring.gain.value = 0;
    const osc = ctx.createOscillator();
    osc.frequency.value = 55;
    const depth = ctx.createGain();
    depth.gain.value = fx.robot;
    osc.connect(depth);
    depth.connect(ring.gain);
    const sum = ctx.createGain();
    node.connect(dry);
    node.connect(ring);
    dry.connect(sum);
    ring.connect(sum);
    osc.start(t);
    nodes.push(dry, ring, osc, depth, sum);
    node = sum;
  }
  const out = ctx.createGain();
  out.gain.value = volume;
  node.connect(out);
  out.connect(dest);
  nodes.push(out);
  if (fx.echo) {
    const d = ctx.createDelay(1);
    d.delayTime.value = 0.27;
    const fb = ctx.createGain();
    fb.gain.value = 0.3 + 0.25 * fx.echo;
    const send = ctx.createGain();
    send.gain.value = 0.5 * fx.echo;
    out.connect(send);
    send.connect(d);
    d.connect(fb);
    fb.connect(d);
    d.connect(dest);
    nodes.push(d, fb, send);
  }
  if (fx.reverb) {
    const cv = ctx.createConvolver();
    cv.buffer = impulse(ctx);
    const send = ctx.createGain();
    send.gain.value = 0.7 * fx.reverb;
    out.connect(send);
    send.connect(cv);
    cv.connect(dest);
    nodes.push(cv, send);
  }
  let stopped = false;
  const done = new Promise<void>(res => {
    src.onended = () => res();
  });
  src.start(t);
  // les effets (écho, réverbération) s'éteignent d'eux-mêmes : on démonte plus tard
  void done.then(() => setTimeout(() => nodes.forEach(n => n.disconnect()), 3000));
  return {
    done,
    stop() {
      if (stopped) return;
      stopped = true;
      try {
        out.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
        src.stop(ctx.currentTime + 0.15);
      } catch {
        /* déjà arrêté */
      }
    },
  };
}
