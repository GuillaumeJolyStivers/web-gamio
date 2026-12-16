import { tr } from './i18n';
// Liaison pair-à-pair (WebRTC) sans serveur de mise en relation : l'hôte génère un code
// d'invitation, l'invité le colle et renvoie un code de réponse. Les codes contiennent la
// description de session complète (candidats ICE inclus), compressée puis encodée en base64.
// Un serveur STUN public sert seulement à découvrir l'adresse publique (traversée de NAT) ;
// en réseau local, la connexion se fait sans lui.

const ICE: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];
const PREFIX_Z = 'NPC1z.';
const PREFIX_P = 'NPC1p.';

function toB64(bytes: Uint8Array) {
  let s = '';
  for (let k = 0; k < bytes.length; k += 0x8000) s += String.fromCharCode(...bytes.subarray(k, k + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64(s: string) {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(b.length);
  for (let k = 0; k < b.length; k++) out[k] = b.charCodeAt(k);
  return out;
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const res = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}

export async function encodeCode(obj: unknown): Promise<string> {
  const raw = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream !== 'undefined') return PREFIX_Z + toB64(await pipe(raw, new CompressionStream('deflate-raw')));
  return PREFIX_P + toB64(raw);
}

export async function decodeCode<T>(code: string): Promise<T> {
  const c = code.replace(/\s+/g, '');
  let raw: Uint8Array;
  if (c.startsWith(PREFIX_Z)) raw = await pipe(fromB64(c.slice(PREFIX_Z.length)), new DecompressionStream('deflate-raw'));
  else if (c.startsWith(PREFIX_P)) raw = fromB64(c.slice(PREFIX_P.length));
  else throw new Error(tr('Code invalide'));
  return JSON.parse(new TextDecoder().decode(raw)) as T;
}

/** Attend la fin de la collecte des candidats ICE (ou un délai, si un STUN ne répond pas). */
function gathered(pc: RTCPeerConnection, ms = 3500) {
  return new Promise<void>(resolve => {
    if (pc.iceGatheringState === 'complete') return resolve();
    const done = () => {
      if (pc.iceGatheringState === 'complete') {
        pc.removeEventListener('icegatheringstatechange', done);
        resolve();
      }
    };
    pc.addEventListener('icegatheringstatechange', done);
    setTimeout(resolve, ms);
  });
}

interface Sdp {
  t: 'offer' | 'answer';
  s: string;
}

export class PeerLink {
  pc = new RTCPeerConnection({ iceServers: ICE });
  ch: RTCDataChannel | null = null;
  open = false;
  onMessage: (msg: unknown) => void = () => {};
  onOpen: () => void = () => {};
  onClose: () => void = () => {};
  private closed = false;

  private bind(ch: RTCDataChannel) {
    this.ch = ch;
    ch.onopen = () => {
      this.open = true;
      this.onOpen();
    };
    ch.onclose = () => this.close();
    ch.onmessage = ev => {
      try {
        this.onMessage(JSON.parse(ev.data as string));
      } catch {
        // message illisible : ignoré
      }
    };
    this.pc.onconnectionstatechange = () => {
      const s = this.pc.connectionState;
      if (s === 'failed' || s === 'closed' || s === 'disconnected') this.close();
    };
  }

  /** Hôte : crée l'invitation (code à transmettre à l'invité). */
  static async offer(): Promise<{ link: PeerLink; code: string }> {
    const link = new PeerLink();
    link.bind(link.pc.createDataChannel('jeu', { ordered: true }));
    await link.pc.setLocalDescription(await link.pc.createOffer());
    await gathered(link.pc);
    const code = await encodeCode({ t: 'offer', s: link.pc.localDescription!.sdp } satisfies Sdp);
    return { link, code };
  }

  /** Hôte : applique le code de réponse de l'invité. */
  async accept(code: string) {
    const d = await decodeCode<Sdp>(code);
    if (d.t !== 'answer') throw new Error(tr('Ce code n\'est pas une réponse'));
    await this.pc.setRemoteDescription({ type: 'answer', sdp: d.s });
  }

  /** Invité : lit l'invitation et produit le code de réponse. */
  static async answer(code: string): Promise<{ link: PeerLink; code: string }> {
    const d = await decodeCode<Sdp>(code);
    if (d.t !== 'offer') throw new Error(tr('Ce code n\'est pas une invitation'));
    const link = new PeerLink();
    link.pc.ondatachannel = ev => link.bind(ev.channel);
    await link.pc.setRemoteDescription({ type: 'offer', sdp: d.s });
    await link.pc.setLocalDescription(await link.pc.createAnswer());
    await gathered(link.pc);
    return { link, code: await encodeCode({ t: 'answer', s: link.pc.localDescription!.sdp } satisfies Sdp) };
  }

  send(msg: unknown) {
    if (this.ch && this.ch.readyState === 'open') this.ch.send(JSON.stringify(msg));
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    const was = this.open;
    this.open = false;
    try {
      this.ch?.close();
      this.pc.close();
    } catch {
      // déjà fermé
    }
    if (was) this.onClose();
  }
}
