'use client';

// The call screen, drawn the same for a real call and the tutorial's.
//
// ---------------------------------------------------------------------------
// THE REPORT ROUTE TRAVELS WITH THE CALL (AGENTS.md: every room where people
// reach each other has one, on the same screen). It is written out in words,
// at the TOP of the screen, and hang-up is at the bottom: the two are never
// side by side, so nobody reports by mistake while reaching for hang-up, and
// nobody has to hunt for Report while a call is going wrong. Reporting does not
// end the call; the person decides that separately.
//
// WHAT IS KEPT is said on the screen, to everybody: the time and length of the
// call, never the call. A minor is told the same thing in so many words.
// ---------------------------------------------------------------------------

import { useEffect, useRef, type ReactNode } from 'react';
import { Avatar } from '@/components/ui';
import { FlagGlyph, FlipGlyph, HangUpGlyph, MicGlyph, MicOffGlyph, VideoGlyph, VideoOffGlyph } from '@/components/Glyph';

export interface CallScreenProps {
  otherName: string;
  /** "Calling", "Connecting", "4:05", "Call ended". */
  status: string;
  /** A video call; false is voice only. */
  video: boolean;
  remote?: MediaStream | null;
  local?: MediaStream | null;
  muted: boolean;
  cameraOff: boolean;
  onMute: () => void;
  onCamera: () => void;
  onFlip?: () => void;
  onHangUp: () => void;
  onReport: () => void;
  reporting: boolean;
  /** The report form, drawn over the call while `reporting`. */
  reportPanel?: ReactNode;
  /** A line of trouble, e.g. a blocked camera. */
  problem?: string;
  /** A minor is in this call. */
  minor?: boolean;
}

function StreamVideo({ stream, muted, className }: { stream: MediaStream | null | undefined; muted: boolean; className: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && el.srcObject !== (stream ?? null)) el.srcObject = stream ?? null;
  }, [stream]);
  return <video ref={ref} autoPlay playsInline muted={muted} className={className} />;
}

function Control({ label, onClick, pressed, children }: { label: string; onClick: () => void; pressed?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className={`flex w-16 flex-col items-center gap-1 text-xs font-semibold ${pressed ? 'text-amber-200' : 'text-white'}`}
    >
      <span className={`grid h-12 w-12 place-items-center rounded-full ${pressed ? 'bg-white/25' : 'bg-white/10'} hover:bg-white/20`}>
        {children}
      </span>
      {label}
    </button>
  );
}

export function CallScreen(props: CallScreenProps) {
  const {
    otherName, status, video, remote, local, muted, cameraOff,
    onMute, onCamera, onFlip, onHangUp, onReport, reporting, reportPanel, problem, minor,
  } = props;
  const showRemote = video && Boolean(remote?.getVideoTracks().length);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Call with ${otherName}`}
      data-call-screen
      className="fixed inset-0 z-[90] flex flex-col bg-[#0b1726] text-white"
      style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {/* The far side's sound plays whether or not there is a picture. */}
      {!showRemote && remote && <StreamVideo stream={remote} muted={false} className="hidden" />}

      <div className="flex items-start justify-between gap-3 px-4 pt-3">
        <button
          type="button"
          onClick={onReport}
          data-call-report
          aria-pressed={reporting}
          className="tap-sm flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3 text-sm font-semibold text-white hover:bg-red-600/80"
        >
          <FlagGlyph size={16} />
          {reporting ? 'Back to the call' : 'Report'}
        </button>
        <div className="min-w-0 text-right">
          <p className="truncate text-base font-bold">{otherName}</p>
          <p className="text-sm text-white/75" aria-live="polite">{status}</p>
        </div>
      </div>

      <div className="relative min-h-0 flex-1">
        {showRemote ? (
          <StreamVideo stream={remote} muted={false} className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div className="grid h-full place-items-center">
            <div className="flex flex-col items-center gap-3">
              <Avatar name={otherName} size={112} onDark />
              <p className="text-sm text-white/70">{video ? 'Camera off' : 'Voice call'}</p>
            </div>
          </div>
        )}
        {video && local && !cameraOff && (
          <StreamVideo
            stream={local}
            muted
            className="absolute bottom-3 right-3 h-36 w-24 rounded-xl object-cover ring-2 ring-white/30 [transform:scaleX(-1)]"
          />
        )}
        {reporting && reportPanel && (
          <div className="absolute inset-0 overflow-y-auto bg-white p-4 text-gray-900">
            <p className="mb-3 text-sm text-gray-600">The call carries on while you write this. Hang up whenever you want to.</p>
            {reportPanel}
          </div>
        )}
      </div>

      <div className="space-y-3 px-4 pb-4 pt-3">
        {problem && <p className="rounded-xl bg-red-500/20 p-3 text-sm" role="alert">{problem}</p>}
        <p className="text-center text-xs text-white/70" data-call-kept>
          {minor
            ? 'This call is logged: the time and how long it lasted. Nothing you say or show is recorded.'
            : 'Only the time and length of this call are kept. Nothing is recorded.'}
        </p>
        <div className="flex items-end justify-center gap-4">
          <Control label={muted ? 'Unmute' : 'Mute'} onClick={onMute} pressed={muted}>
            {muted ? <MicOffGlyph size={22} /> : <MicGlyph size={22} />}
          </Control>
          {video && (
            <Control label={cameraOff ? 'Camera on' : 'Camera off'} onClick={onCamera} pressed={cameraOff}>
              {cameraOff ? <VideoOffGlyph size={22} /> : <VideoGlyph size={22} />}
            </Control>
          )}
          {video && onFlip && (
            <Control label="Switch" onClick={onFlip}>
              <FlipGlyph size={22} />
            </Control>
          )}
          <button
            type="button"
            onClick={onHangUp}
            data-call-hang-up
            className="ml-2 flex w-16 flex-col items-center gap-1 text-xs font-semibold text-white"
          >
            <span className="grid h-14 w-14 place-items-center rounded-full bg-red-600 hover:bg-red-700">
              <HangUpGlyph size={26} />
            </span>
            Hang up
          </button>
        </div>
      </div>
    </div>
  );
}

/** The card that rings. Answer is the larger target; Decline is never under the thumb by accident. */
export function IncomingCallCard({
  otherName,
  video,
  onAnswer,
  onAnswerVoice,
  onDecline,
}: {
  otherName: string;
  video: boolean;
  onAnswer: () => void;
  /** Answer a video call with the camera off. */
  onAnswerVoice?: () => void;
  onDecline: () => void;
}) {
  return (
    <div
      role="alertdialog"
      aria-label={`${otherName} is calling`}
      data-incoming-call
      className="fixed inset-x-3 top-3 z-[95] mx-auto max-w-md rounded-2xl bg-[#0b1726] p-4 text-white lift-3 ring-1 ring-white/10"
      style={{ marginTop: 'env(safe-area-inset-top)' }}
    >
      <div className="flex items-center gap-3">
        <Avatar name={otherName} size={48} onDark />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{otherName}</p>
          <p className="text-sm text-white/75">{video ? 'Video call' : 'Voice call'}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={onDecline} className="tap rounded-full bg-white/10 px-4 font-semibold hover:bg-white/20">
          Decline
        </button>
        <span className="flex-1" />
        {video && onAnswerVoice && (
          <button type="button" onClick={onAnswerVoice} className="tap rounded-full bg-white/10 px-4 font-semibold hover:bg-white/20">
            Voice only
          </button>
        )}
        <button type="button" onClick={onAnswer} data-call-answer className="tap rounded-full bg-emerald-600 px-5 font-bold hover:bg-emerald-700">
          Answer
        </button>
      </div>
    </div>
  );
}
