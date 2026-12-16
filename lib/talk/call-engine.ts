'use client';

// The phone-to-phone half of a call. Each phone gathers every route before it
// sends its offer or answer, so a call needs exactly one of each through the
// database. Knows nothing about the database; lib/live/calls.ts carries them.

export type Facing = 'user' | 'environment';

/** Can this browser make a call at all? Needs a secure page, WebRTC and a camera API. */
export function canCall(): boolean {
  if (typeof window === 'undefined') return false;
  if (!window.isSecureContext) return false;
  return typeof window.RTCPeerConnection === 'function' && Boolean(navigator.mediaDevices?.getUserMedia);
}

/** Microphone, and the camera when it is a video call. */
export async function openMedia(video: boolean, facing: Facing = 'user'): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    video: video ? { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 } } : false,
  });
}

/** Stop every track: the camera light goes out. */
export function stopMedia(stream: MediaStream | null | undefined): void {
  stream?.getTracks().forEach((t) => t.stop());
}

/**
 * Wait until the phone has found its routes, or until `timeoutMs`. On a slow
 * network the last route can take a long time to appear; the ones already
 * found are almost always enough, so waiting has a limit.
 */
export function gathered(pc: RTCPeerConnection, timeoutMs = 4000): Promise<void> {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      pc.removeEventListener('icegatheringstatechange', check);
      resolve();
    };
    const check = () => { if (pc.iceGatheringState === 'complete') done(); };
    const timer = setTimeout(done, timeoutMs);
    pc.addEventListener('icegatheringstatechange', check);
  });
}

/** What each phone tells the other about itself: a turned-off camera is otherwise just black video. */
export interface SideState {
  camera: boolean;
  mic: boolean;
}

export interface Connection {
  pc: RTCPeerConnection;
  /** Sends this phone's state now and whenever the channel (re)opens. */
  tell: (state: SideState) => void;
}

/**
 * The connection, with a small channel for each side's camera and microphone
 * state. Both phones create it the same way (negotiated, id 0) before the
 * offer or answer, so it needs no messages of its own.
 */
export function newConnection(iceServers: RTCIceServer[], heard: (state: SideState) => void): Connection {
  const pc = new RTCPeerConnection({ iceServers, bundlePolicy: 'max-bundle' });
  const channel = pc.createDataChannel('state', { negotiated: true, id: 0 });
  let mine: SideState = { camera: true, mic: true };
  const send = () => { if (channel.readyState === 'open') channel.send(JSON.stringify(mine)); };
  channel.onopen = send;
  channel.onmessage = (event) => {
    try {
      const said = JSON.parse(String(event.data)) as Partial<SideState>;
      heard({ camera: said.camera !== false, mic: said.mic !== false });
    } catch { /* not ours */ }
  };
  return { pc, tell: (state) => { mine = state; send(); } };
}

export function addMedia(pc: RTCPeerConnection, stream: MediaStream): void {
  for (const track of stream.getTracks()) pc.addTrack(track, stream);
}

/** The caller's side: make the offer, with every route in it. */
export async function makeOffer(pc: RTCPeerConnection, video: boolean): Promise<string> {
  // Ask to receive video even when this phone sends none, so either person
  // can turn a camera on later without a second offer.
  if (video && !pc.getTransceivers().some((t) => t.receiver.track.kind === 'video')) {
    pc.addTransceiver('video', { direction: 'recvonly' });
  }
  await pc.setLocalDescription(await pc.createOffer());
  await gathered(pc);
  return pc.localDescription?.sdp ?? '';
}

/** The answering side: read the offer, make the answer. */
export async function makeAnswer(pc: RTCPeerConnection, offer: string): Promise<string> {
  await pc.setRemoteDescription({ type: 'offer', sdp: offer });
  await pc.setLocalDescription(await pc.createAnswer());
  await gathered(pc);
  return pc.localDescription?.sdp ?? '';
}

export async function takeAnswer(pc: RTCPeerConnection, answer: string): Promise<void> {
  if (pc.signalingState !== 'have-local-offer') return;
  await pc.setRemoteDescription({ type: 'answer', sdp: answer });
}

/** Mute or unmute: the track stays, so unmuting is instant. */
export function setSending(stream: MediaStream | null, kind: 'audio' | 'video', on: boolean): void {
  stream?.getTracks().filter((t) => t.kind === kind).forEach((t) => { t.enabled = on; });
}

/**
 * The front camera or the back one. The new camera is opened first and the
 * old one stopped after, so the other person never sees the picture freeze on
 * a phone that cannot open the second camera.
 */
export async function switchCamera(pc: RTCPeerConnection, stream: MediaStream, to: Facing): Promise<MediaStream> {
  const fresh = await navigator.mediaDevices.getUserMedia({ video: { facingMode: to } });
  const track = fresh.getVideoTracks()[0];
  const was = stream.getVideoTracks()[0];
  if (track && was) track.enabled = was.enabled;
  const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
  if (sender && track) await sender.replaceTrack(track);
  stream.getVideoTracks().forEach((t) => { stream.removeTrack(t); t.stop(); });
  if (track) stream.addTrack(track);
  return stream;
}

/** Words for the person, from what the browser said. */
export function mediaProblem(cause: unknown): string {
  const name = (cause as { name?: string } | null)?.name ?? '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'The camera or microphone is blocked. Allow it for this site in your browser settings, then try again.';
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    return 'No camera or microphone was found on this device.';
  }
  if (name === 'NotReadableError') {
    return 'Another app is using the camera or microphone. Close it, then try again.';
  }
  return 'The camera or microphone could not be opened.';
}

/** "4:05", for the time on the call screen. */
export function callClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}
