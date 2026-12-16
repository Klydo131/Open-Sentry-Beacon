'use client';

// The phone-to-phone half of a call (docs/VIDEO-CALLS.md).
//
// ONE OFFER, ONE ANSWER. Each phone waits until it has found every route it
// can be reached by, then sends them all at once inside its offer or answer.
// That costs a second or two before the call connects, and it buys a lot: the
// database carries exactly two short messages per call, the read rules for
// them stay simple, and there is no stream of fragments to keep in order.
//
// THE CAMERA AND MICROPHONE are asked for when the person presses call or
// answer, never earlier, and every track is stopped when the call ends, so the
// camera light goes out with the call.
//
// Nothing here knows about the database. lib/live/calls.ts carries the offer
// and the answer; this file only makes and reads them.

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

export function newConnection(iceServers: RTCIceServer[]): RTCPeerConnection {
  return new RTCPeerConnection({ iceServers, bundlePolicy: 'max-bundle' });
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
