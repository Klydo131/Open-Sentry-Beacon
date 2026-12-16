'use client';

// The one place a real call runs (docs/VIDEO-CALLS.md).
//
// ---------------------------------------------------------------------------
// Drawn once, in the signed-in shell, beside the Talk dock. It listens for a
// call ringing for this person, and for a button anywhere asking to call
// somebody (lib/live/call-bus.ts), and owns the camera, the connection and the
// call screen while a call lasts. One host means one camera open at a time.
//
// THE ORDER MATTERS. The camera and microphone are asked for BEFORE the call
// is started in the database, so a blocked camera never rings the other
// person for nothing. Hanging up stops every track first and tells the
// database second, so the camera light goes out even when the network has
// gone.
//
// Every rule about who may call whom is the database's. When it says no, its
// own sentence is what the person reads.
// ---------------------------------------------------------------------------

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveSession } from '@/lib/live/session';
import { db } from '@/lib/live/data';
import * as calls from '@/lib/live/calls';
import { onAskToCall, type CallAsk } from '@/lib/live/call-bus';
import {
  addMedia, callClock, canCall, makeAnswer, makeOffer, mediaProblem, newConnection,
  openMedia, setSending, stopMedia, switchCamera, takeAnswer, type Facing,
} from '@/lib/talk/call-engine';
import { CallScreen, IncomingCallCard } from '@/components/talk/CallScreen';
import { LiveReportForm } from '@/components/LiveSafeguarding';
import { errorText } from '@/components/live/shared';

type Phase = 'starting' | 'calling' | 'connecting' | 'live' | 'ended';

interface Current {
  id: string;
  role: 'caller' | 'callee';
  otherId: string;
  otherName: string;
  video: boolean;
  pairingId?: string;
  minor: boolean;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function nameOf(id: string | null): Promise<string> {
  if (!id) return 'Somebody from your church';
  try {
    const { data } = await db().from('profiles').select('full_name').eq('id', id).maybeSingle();
    return (data?.full_name as string | undefined) || 'Somebody from your church';
  } catch {
    return 'Somebody from your church';
  }
}

export function CallHost() {
  const { profile } = useLiveSession();
  const me = profile?.id ?? '';

  const [incoming, setIncoming] = useState<(calls.CallRow & { name: string }) | null>(null);
  const [current, setCurrent] = useState<Current | null>(null);
  const [phase, setPhase] = useState<Phase>('starting');
  const [status, setStatus] = useState('');
  const [problem, setProblem] = useState('');
  const [local, setLocal] = useState<MediaStream | null>(null);
  const [remote, setRemote] = useState<MediaStream | null>(null);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [facing, setFacing] = useState<Facing>('user');
  const [reporting, setReporting] = useState(false);
  const [liveSince, setLiveSince] = useState(0);
  const [, tick] = useState(0);

  const pc = useRef<RTCPeerConnection | null>(null);
  const localRef = useRef<MediaStream | null>(null);
  const currentRef = useRef<Current | null>(null);
  const finished = useRef(false);

  // ------------------------------------------------------------------ ending
  const finish = useCallback((words: string) => {
    if (finished.current) return;
    finished.current = true;
    stopMedia(localRef.current);
    localRef.current = null;
    try { pc.current?.close(); } catch { /* already closed */ }
    pc.current = null;
    setLocal(null);
    setRemote(null);
    setPhase('ended');
    setStatus(words);
    setReporting(false);
    // The screen stays long enough to read why, then goes.
    setTimeout(() => {
      currentRef.current = null;
      setCurrent(null);
      setProblem('');
    }, 1800);
  }, []);

  const hangUp = useCallback(() => {
    const call = currentRef.current;
    finish('Call ended');
    if (call?.id) void calls.endCall(call.id);
  }, [finish]);

  // ------------------------------------------------------------ the connection
  const connect = useCallback(async (call: Current, stream: MediaStream): Promise<RTCPeerConnection> => {
    const connection = newConnection(await calls.iceServers(call.id));
    pc.current = connection;
    addMedia(connection, stream);
    connection.ontrack = (event) => {
      setRemote(event.streams[0] ?? new MediaStream([event.track]));
    };
    connection.onconnectionstatechange = () => {
      const state = connection.connectionState;
      if (state === 'connected') {
        setPhase('live');
        setLiveSince((was) => was || Date.now());
        setProblem('');
      } else if (state === 'failed') {
        setProblem('The call could not connect. One of you may be on a network that blocks calls.');
        const id = currentRef.current?.id;
        finish('Could not connect');
        if (id) void calls.endCall(id);
      }
    };
    return connection;
  }, [finish]);

  const begin = (call: Current) => {
    finished.current = false;
    currentRef.current = call;
    setCurrent(call);
    setProblem('');
    setMuted(false);
    setCameraOff(false);
    setFacing('user');
    setReporting(false);
    setLiveSince(0);
  };

  // ------------------------------------------------------------- calling out
  const callOut = useCallback(async (ask: CallAsk) => {
    if (currentRef.current) return;
    begin({ id: '', role: 'caller', otherId: ask.otherId, otherName: ask.otherName, video: ask.video, pairingId: ask.pairingId, minor: false });
    setPhase('starting');
    setStatus('Starting');
    if (!canCall()) { setProblem('This browser cannot make calls. Try an up-to-date Chrome, Safari, Firefox or Edge.'); finish('Not started'); return; }

    let stream: MediaStream;
    try {
      stream = await openMedia(ask.video);
    } catch (cause) {
      setProblem(mediaProblem(cause));
      finish('Not started');
      return;
    }
    localRef.current = stream;
    setLocal(stream);

    let id = '';
    try {
      id = await calls.startCall(ask.otherId, ask.video);
    } catch (cause) {
      setProblem(errorText(cause));
      finish('Not started');
      return;
    }
    // Hung up while the call was being set up: the ring is called off too.
    if (finished.current || !currentRef.current) { void calls.endCall(id); return; }
    const row = await calls.readCall(id);
    const before = currentRef.current as Current | null;
    if (finished.current || !before) { void calls.endCall(id); return; }
    const call: Current = { ...before, id, minor: Boolean(row?.minor_involved) };
    currentRef.current = call;
    setCurrent(call);
    setPhase('calling');
    setStatus('Calling');

    try {
      const connection = await connect(call, stream);
      const offer = await makeOffer(connection, ask.video);
      if (finished.current) return;
      await calls.sendSignal(id, 'offer', offer);
    } catch (cause) {
      setProblem(errorText(cause));
      finish('Could not connect');
      void calls.endCall(id);
    }
  }, [connect, finish]);

  // --------------------------------------------------------------- answering
  const answer = useCallback(async (row: calls.CallRow & { name: string }, withVideo: boolean) => {
    setIncoming(null);
    if (currentRef.current) return;
    const video = row.video && withVideo;
    begin({ id: row.id, role: 'callee', otherId: row.caller_id ?? '', otherName: row.name, video, pairingId: row.pairing_id ?? undefined, minor: row.minor_involved });
    setPhase('connecting');
    setStatus('Connecting');
    if (!canCall()) { setProblem('This browser cannot take calls. Try an up-to-date Chrome, Safari, Firefox or Edge.'); finish('Not answered'); void calls.answerCall(row.id, false).catch(() => {}); return; }

    let stream: MediaStream;
    try {
      stream = await openMedia(video);
    } catch (cause) {
      // A blocked camera on a video call can still be a voice call.
      try {
        if (!video) throw cause;
        stream = await openMedia(false);
        setProblem('The camera could not be opened, so this is a voice call.');
      } catch (again) {
        setProblem(mediaProblem(again));
        finish('Not answered');
        void calls.answerCall(row.id, false).catch(() => {});
        return;
      }
    }
    localRef.current = stream;
    setLocal(stream);

    try {
      await calls.answerCall(row.id, true);
      if (finished.current || !currentRef.current) { void calls.endCall(row.id); return; }
      const connection = await connect(currentRef.current, stream);
      // The offer is usually already there; if the caller's phone is slow,
      // it arrives within a few seconds.
      let offer: string | null = null;
      for (let i = 0; i < 30 && !offer && !finished.current; i++) {
        offer = await calls.readSignal(row.id, 'offer');
        if (!offer) await sleep(700);
      }
      if (finished.current) return;
      if (!offer) throw new Error('The call could not connect.');
      const reply = await makeAnswer(connection, offer);
      if (finished.current) return;
      await calls.sendSignal(row.id, 'answer', reply);
    } catch (cause) {
      setProblem(errorText(cause));
      finish('Could not connect');
      void calls.endCall(row.id);
    }
  }, [connect, finish]);

  const decline = useCallback(async (row: calls.CallRow) => {
    setIncoming(null);
    await calls.answerCall(row.id, false).catch(() => {});
  }, []);

  // ------------------------------------------------------- watching the call
  const follow = useCallback(async () => {
    const call = currentRef.current;
    if (!call?.id || finished.current) return;
    const row = await calls.readCall(call.id);
    if (!row || finished.current) return;
    if (row.state === 'declined') { finish(`${call.otherName} could not take the call`); return; }
    if (row.state === 'missed') { finish(call.role === 'caller' ? 'No answer' : 'Missed call'); return; }
    if (row.state === 'ended') { finish('Call ended'); return; }
    if (row.state === 'active' && call.role === 'caller' && pc.current?.signalingState === 'have-local-offer') {
      setPhase((p) => (p === 'calling' ? 'connecting' : p));
      setStatus((s) => (s === 'Calling' ? 'Connecting' : s));
      const reply = await calls.readSignal(call.id, 'answer');
      if (reply && pc.current) await takeAnswer(pc.current, reply).catch(() => {});
    }
  }, [finish]);

  const callId = current?.id ?? '';
  useEffect(() => {
    if (!callId) return;
    const stop = calls.watchCall(callId, () => { void follow(); });
    // Realtime can be slow to start or blocked by a network; asking every two
    // seconds as well costs one small read and means nothing waits on it.
    const poll = setInterval(() => { void follow(); }, 2000);
    return () => { stop(); clearInterval(poll); };
  }, [callId, follow]);

  // Nobody answered within the minute: the caller's phone gives up, as the
  // database does.
  useEffect(() => {
    if (!callId || current?.role !== 'caller' || phase !== 'calling') return;
    const timer = setTimeout(() => {
      if (currentRef.current?.id === callId && !finished.current) {
        finish('No answer');
        void calls.endCall(callId);
      }
    }, calls.RING_MS);
    return () => clearTimeout(timer);
  }, [callId, current?.role, phase, finish]);

  // The clock on the screen.
  useEffect(() => {
    if (phase !== 'live') return;
    const timer = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  // Closing the page is hanging up.
  useEffect(() => {
    const leave = () => {
      const id = currentRef.current?.id;
      stopMedia(localRef.current);
      if (id && !finished.current) void calls.endCall(id);
    };
    window.addEventListener('pagehide', leave);
    return () => window.removeEventListener('pagehide', leave);
  }, []);

  // ---------------------------------------------------------- hearing a ring
  const checkRinging = useCallback(async () => {
    if (!me) return;
    const row = await calls.ringingForMe(me);
    if (!row || currentRef.current) { setIncoming(null); return; }
    setIncoming((was) => (was?.id === row.id ? was : { ...row, name: '' }));
    const name = await nameOf(row.caller_id);
    setIncoming((was) => (was?.id === row.id ? { ...row, name } : was));
  }, [me]);

  useEffect(() => {
    if (!me) return;
    void checkRinging();
    const stop = calls.watchIncoming(me, () => { void checkRinging(); });
    return stop;
  }, [me, checkRinging]);

  // The card goes when the ring would have stopped.
  useEffect(() => {
    if (!incoming) return;
    const left = new Date(incoming.started_at).getTime() + calls.RING_MS - Date.now();
    const timer = setTimeout(() => setIncoming(null), Math.max(0, left));
    return () => clearTimeout(timer);
  }, [incoming]);

  useEffect(() => onAskToCall((ask) => { void callOut(ask); }), [callOut]);

  // ------------------------------------------------------------------ drawing
  if (!me) return null;

  if (current) {
    const words = phase === 'live' && liveSince ? callClock(Date.now() - liveSince) : status;
    return (
      <CallScreen
        otherName={current.otherName}
        status={words}
        video={current.video}
        local={local}
        remote={remote}
        muted={muted}
        cameraOff={cameraOff}
        minor={current.minor}
        problem={problem}
        onMute={() => { setSending(localRef.current, 'audio', muted); setMuted(!muted); }}
        onCamera={() => { setSending(localRef.current, 'video', cameraOff); setCameraOff(!cameraOff); }}
        onFlip={() => {
          const stream = localRef.current;
          const connection = pc.current;
          if (!stream || !connection) return;
          const next: Facing = facing === 'user' ? 'environment' : 'user';
          switchCamera(connection, stream, next)
            .then((s) => { setFacing(next); setLocal(new MediaStream(s.getTracks())); })
            .catch(() => setProblem('This device has only one camera.'));
        }}
        onHangUp={phase === 'ended' ? () => { currentRef.current = null; setCurrent(null); } : hangUp}
        onReport={() => setReporting((was) => !was)}
        reporting={reporting}
        reportPanel={current.otherId ? (
          <LiveReportForm
            subjectId={current.otherId}
            subjectName={current.otherName}
            pairingId={current.pairingId}
            onDone={() => setReporting(false)}
          />
        ) : undefined}
      />
    );
  }

  if (incoming) {
    return (
      <IncomingCallCard
        otherName={incoming.name || 'Somebody from your church'}
        video={incoming.video}
        onAnswer={() => { void answer(incoming, true); }}
        onAnswerVoice={() => { void answer(incoming, false); }}
        onDecline={() => { void decline(incoming); }}
      />
    );
  }

  return null;
}
