'use client';

// Runs a real call: the ring, the camera, the connection and the call screen.
// Mounted once above the routes (components/live/LiveCalls.tsx), so a call
// survives moving between pages, and there is never a second camera open.
// The database decides who may call whom; its own sentence is what a refused
// person reads.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveSession } from '@/lib/live/session';
import { db } from '@/lib/live/data';
import * as calls from '@/lib/live/calls';
import { onAskToCall, type CallAsk } from '@/lib/live/call-bus';
import {
  addMedia, callClock, canCall, makeAnswer, makeOffer, mediaProblem, newConnection,
  openMedia, setSending, stopMedia, switchCamera, takeAnswer,
  type Connection, type Facing, type SideState,
} from '@/lib/talk/call-engine';
import { CallScreen, IncomingCallCard } from '@/components/talk/CallScreen';
import { LiveReportForm } from '@/components/LiveSafeguarding';
import { errorText } from '@/components/live/shared';

type Phase = 'starting' | 'calling' | 'connecting' | 'live' | 'reconnecting' | 'ended';

interface Call {
  id: string;
  role: 'caller' | 'callee';
  otherId: string;
  otherName: string;
  video: boolean;
  pairingId?: string;
  minor: boolean;
  phase: Phase;
  /** Why it ended, once it has. */
  ending: string;
  problem: string;
  liveSince: number;
}

type Ringing = calls.CallRow & { name: string };

const SOMEBODY = 'Somebody from your church';
const PHASE_WORDS: Record<Exclude<Phase, 'live' | 'ended'>, string> = {
  starting: 'Starting',
  calling: 'Calling',
  connecting: 'Connecting',
  reconnecting: 'Reconnecting',
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function nameOf(id: string | null): Promise<string> {
  if (!id) return SOMEBODY;
  try {
    const { data } = await db().from('profiles').select('full_name').eq('id', id).maybeSingle();
    return (data?.full_name as string | undefined) || SOMEBODY;
  } catch {
    return SOMEBODY;
  }
}

export function CallHost() {
  const { profile } = useLiveSession();
  const me = profile?.id ?? '';

  const [ringing, setRinging] = useState<Ringing | null>(null);
  const [call, setCall] = useState<Call | null>(null);
  const [local, setLocal] = useState<MediaStream | null>(null);
  const [remote, setRemote] = useState<MediaStream | null>(null);
  const [theirs, setTheirs] = useState<SideState>({ camera: true, mic: true });
  const [mine, setMine] = useState<SideState>({ camera: true, mic: true });
  const [facing, setFacing] = useState<Facing>('user');
  const [reporting, setReporting] = useState(false);
  const [, tick] = useState(0);

  const callRef = useRef<Call | null>(null);
  const conn = useRef<Connection | null>(null);
  const media = useRef<MediaStream | null>(null);
  // Every call gets a number; an async step from an older call checks it and stops.
  const generation = useRef(0);

  const update = useCallback((change: Partial<Call>) => {
    if (!callRef.current) return;
    callRef.current = { ...callRef.current, ...change };
    setCall(callRef.current);
  }, []);

  const still = (g: number) => generation.current === g && callRef.current?.phase !== 'ended';

  const release = useCallback(() => {
    stopMedia(media.current);
    media.current = null;
    try { conn.current?.pc.close(); } catch { /* already closed */ }
    conn.current = null;
    setLocal(null);
    setRemote(null);
  }, []);

  const finish = useCallback((ending: string, problem?: string) => {
    const was = callRef.current;
    if (!was || was.phase === 'ended') return;
    release();
    update({ phase: 'ended', ending, ...(problem ? { problem } : {}) });
    setReporting(false);
    const g = generation.current;
    setTimeout(() => {
      if (generation.current !== g) return;
      callRef.current = null;
      setCall(null);
    }, 1800);
  }, [release, update]);

  const hangUp = useCallback(() => {
    const id = callRef.current?.id;
    finish('Call ended');
    if (id) void calls.endCall(id);
  }, [finish]);

  const begin = (start: Omit<Call, 'phase' | 'ending' | 'problem' | 'liveSince'>, phase: Phase): number => {
    generation.current += 1;
    callRef.current = { ...start, phase, ending: '', problem: '', liveSince: 0 };
    setCall(callRef.current);
    setMine({ camera: true, mic: true });
    setTheirs({ camera: true, mic: true });
    setFacing('user');
    setReporting(false);
    return generation.current;
  };

  const connect = useCallback(async (g: number, id: string, stream: MediaStream): Promise<RTCPeerConnection | null> => {
    const servers = await calls.iceServers(id);
    if (!still(g)) return null;
    const c = newConnection(servers, (state) => { if (generation.current === g) setTheirs(state); });
    conn.current = c;
    addMedia(c.pc, stream);
    c.pc.ontrack = (event) => {
      if (generation.current === g) setRemote(event.streams[0] ?? new MediaStream([event.track]));
    };
    c.pc.onconnectionstatechange = () => {
      if (!still(g)) return;
      const state = c.pc.connectionState;
      if (state === 'connected') {
        update({ phase: 'live', problem: '', liveSince: callRef.current?.liveSince || Date.now() });
      } else if (state === 'disconnected') {
        update({ phase: 'reconnecting' });
      } else if (state === 'failed') {
        finish('Could not connect', 'The call could not connect. One of you may be on a network that blocks calls.');
        void calls.endCall(id);
      }
    };
    return c.pc;
  }, [finish, update]);

  const callOut = useCallback(async (ask: CallAsk) => {
    if (callRef.current && callRef.current.phase !== 'ended') return;
    const g = begin({ id: '', role: 'caller', otherId: ask.otherId, otherName: ask.otherName, video: ask.video, pairingId: ask.pairingId, minor: false }, 'starting');
    if (!canCall()) { finish('Not started', 'This browser cannot make calls. Try an up-to-date Chrome, Safari, Firefox or Edge.'); return; }

    // The camera first: a blocked camera never rings the other person for nothing.
    let stream: MediaStream;
    try {
      stream = await openMedia(ask.video);
    } catch (cause) {
      finish('Not started', mediaProblem(cause));
      return;
    }
    if (!still(g)) { stopMedia(stream); return; }
    media.current = stream;
    setLocal(stream);

    let id: string;
    try {
      id = await calls.startCall(ask.otherId, ask.video);
    } catch (cause) {
      finish('Not started', errorText(cause));
      return;
    }
    if (!still(g)) { void calls.endCall(id); return; }
    const row = await calls.readCall(id);
    if (!still(g)) { void calls.endCall(id); return; }
    update({ id, phase: 'calling', minor: Boolean(row?.minor_involved) });

    try {
      const pc = await connect(g, id, stream);
      if (!pc) return;
      const offer = await makeOffer(pc, ask.video);
      if (!still(g)) return;
      await calls.sendSignal(id, 'offer', offer);
    } catch (cause) {
      finish('Could not connect', errorText(cause));
      void calls.endCall(id);
    }
  }, [connect, finish, update]);

  const answer = useCallback(async (row: Ringing, withVideo: boolean) => {
    setRinging(null);
    if (callRef.current && callRef.current.phase !== 'ended') return;
    const video = row.video && withVideo;
    const g = begin({ id: row.id, role: 'callee', otherId: row.caller_id ?? '', otherName: row.name || SOMEBODY, video, pairingId: row.pairing_id ?? undefined, minor: row.minor_involved }, 'connecting');
    const refuse = (problem: string) => {
      finish('Not answered', problem);
      void calls.answerCall(row.id, false).catch(() => {});
    };
    if (!canCall()) { refuse('This browser cannot take calls. Try an up-to-date Chrome, Safari, Firefox or Edge.'); return; }

    let stream: MediaStream;
    try {
      stream = await openMedia(video);
    } catch (cause) {
      if (!video) { refuse(mediaProblem(cause)); return; }
      try {
        stream = await openMedia(false);
        update({ video: false, problem: 'The camera could not be opened, so this is a voice call.' });
      } catch (again) {
        refuse(mediaProblem(again));
        return;
      }
    }
    if (!still(g)) { stopMedia(stream); return; }
    media.current = stream;
    setLocal(stream);

    try {
      await calls.answerCall(row.id, true);
      if (!still(g)) { void calls.endCall(row.id); return; }
      const pc = await connect(g, row.id, stream);
      if (!pc) return;
      let offer: string | null = null;
      for (let i = 0; i < 30 && !offer && still(g); i++) {
        offer = await calls.readSignal(row.id, 'offer');
        if (!offer) await sleep(700);
      }
      if (!still(g)) return;
      if (!offer) throw new Error('The call could not connect.');
      const reply = await makeAnswer(pc, offer);
      if (!still(g)) return;
      await calls.sendSignal(row.id, 'answer', reply);
    } catch (cause) {
      finish('Could not connect', errorText(cause));
      void calls.endCall(row.id);
    }
  }, [connect, finish, update]);

  const decline = useCallback((row: Ringing) => {
    setRinging(null);
    void calls.answerCall(row.id, false).catch(() => {});
  }, []);

  // The other side's answer, decline or hang-up, by realtime and by asking.
  const follow = useCallback(async () => {
    const now = callRef.current;
    if (!now?.id || now.phase === 'ended') return;
    const g = generation.current;
    const row = await calls.readCall(now.id);
    if (!row || !still(g)) return;
    if (row.state === 'declined') { finish(`${now.otherName} could not take the call`); return; }
    if (row.state === 'missed') { finish(now.role === 'caller' ? 'No answer' : 'Missed call'); return; }
    if (row.state === 'ended') { finish('Call ended'); return; }
    const pc = conn.current?.pc;
    if (row.state === 'active' && now.role === 'caller' && pc?.signalingState === 'have-local-offer') {
      if (now.phase === 'calling') update({ phase: 'connecting' });
      const reply = await calls.readSignal(now.id, 'answer');
      if (reply && still(g)) await takeAnswer(pc, reply).catch(() => {});
    }
  }, [finish, update]);

  const callId = call?.id ?? '';
  const isLive = call?.phase === 'live';
  useEffect(() => {
    if (!callId) return;
    const stop = calls.watchCall(callId, () => { void follow(); });
    // Realtime can be slow to start or blocked on a network; asking as well
    // means nothing waits on it. Less often once the call is up.
    const poll = setInterval(() => { void follow(); }, isLive ? 5000 : 2000);
    return () => { stop(); clearInterval(poll); };
  }, [callId, isLive, follow]);

  const waiting = call?.role === 'caller' && call.phase === 'calling';
  useEffect(() => {
    if (!callId || !waiting) return;
    const timer = setTimeout(() => {
      if (callRef.current?.id === callId && callRef.current.phase === 'calling') {
        finish('No answer');
        void calls.endCall(callId);
      }
    }, calls.RING_MS);
    return () => clearTimeout(timer);
  }, [callId, waiting, finish]);

  useEffect(() => {
    if (!isLive) return;
    const timer = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [isLive]);

  // Leaving the page, or this host going away, is hanging up.
  useEffect(() => {
    const leave = () => {
      const id = callRef.current?.phase !== 'ended' ? callRef.current?.id : '';
      release();
      if (id) void calls.endCall(id);
    };
    window.addEventListener('pagehide', leave);
    return () => { window.removeEventListener('pagehide', leave); leave(); };
  }, [release]);

  const checkRinging = useCallback(async () => {
    if (!me) return;
    const row = await calls.ringingForMe(me);
    if (!row || (callRef.current && callRef.current.phase !== 'ended')) { setRinging(null); return; }
    setRinging((was) => (was?.id === row.id ? was : { ...row, name: '' }));
    const name = await nameOf(row.caller_id);
    setRinging((was) => (was?.id === row.id ? { ...was, name } : was));
  }, [me]);

  useEffect(() => {
    if (!me) return;
    void checkRinging();
    return calls.watchIncoming(me, () => { void checkRinging(); });
  }, [me, checkRinging]);

  // The card goes when the ringing would have stopped, and buzzes until then
  // where the phone allows it.
  useEffect(() => {
    if (!ringing) return;
    const left = new Date(ringing.started_at).getTime() + calls.RING_MS - Date.now();
    const gone = setTimeout(() => setRinging(null), Math.max(0, left));
    const buzz = () => { try { navigator.vibrate?.([400, 200, 400]); } catch { /* not allowed yet */ } };
    buzz();
    const again = setInterval(buzz, 2500);
    return () => { clearTimeout(gone); clearInterval(again); try { navigator.vibrate?.(0); } catch { /* nothing to stop */ } };
  }, [ringing]);

  useEffect(() => onAskToCall((ask) => { void callOut(ask); }), [callOut]);

  const tell = (next: SideState) => { setMine(next); conn.current?.tell(next); };

  if (!me) return null;

  if (call) {
    const status = call.phase === 'live'
      ? callClock(Date.now() - call.liveSince)
      : call.phase === 'ended' ? call.ending : PHASE_WORDS[call.phase];
    return (
      <CallScreen
        otherName={call.otherName}
        status={status}
        video={call.video}
        local={local}
        remote={remote}
        theirCamera={theirs.camera}
        theirMic={theirs.mic}
        mirror={facing === 'user'}
        muted={!mine.mic}
        cameraOff={!mine.camera}
        minor={call.minor}
        problem={call.problem}
        onMute={() => { setSending(media.current, 'audio', !mine.mic); tell({ ...mine, mic: !mine.mic }); }}
        onCamera={() => { setSending(media.current, 'video', !mine.camera); tell({ ...mine, camera: !mine.camera }); }}
        onFlip={() => {
          const stream = media.current;
          const pc = conn.current?.pc;
          if (!stream || !pc) return;
          const next: Facing = facing === 'user' ? 'environment' : 'user';
          switchCamera(pc, stream, next)
            .then((s) => { setFacing(next); setLocal(new MediaStream(s.getTracks())); })
            .catch(() => update({ problem: 'This device has only one camera.' }));
        }}
        onHangUp={call.phase === 'ended' ? () => { generation.current += 1; callRef.current = null; setCall(null); } : hangUp}
        onReport={() => setReporting((was) => !was)}
        reporting={reporting}
        reportPanel={call.otherId ? (
          <LiveReportForm
            subjectId={call.otherId}
            subjectName={call.otherName}
            pairingId={call.pairingId}
            onDone={() => setReporting(false)}
          />
        ) : undefined}
      />
    );
  }

  if (ringing) {
    return (
      <IncomingCallCard
        otherName={ringing.name || SOMEBODY}
        video={ringing.video}
        onAnswer={() => { void answer(ringing, true); }}
        onAnswerVoice={() => { void answer(ringing, false); }}
        onDecline={() => decline(ringing)}
      />
    );
  }

  return null;
}
