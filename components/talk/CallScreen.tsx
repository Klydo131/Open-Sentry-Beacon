'use client';

// One call screen for a real call and the tutorial's. Report sits at the top,
// in words, and hang-up at the bottom: never side by side, so neither is
// pressed while reaching for the other (AGENTS.md: the report route travels
// with every room where people reach each other).

import { useEffect, useRef, type ReactNode } from 'react';
import { Avatar } from '@/components/ui';
import { FlagGlyph, MicGlyph, VideoGlyph } from '@/components/Glyph';

// Only this screen draws these, and it is fetched when a call starts, so they
// stay out of every page's first load (tests/the-door-is-light.mjs).
function CallIcon({ size = 22, children }: { size?: number; children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="inline-block shrink-0">
      {children}
    </svg>
  );
}

function VideoOffGlyph({ size }: { size?: number }) {
  return (
    <CallIcon size={size}>
      <path d="M15.5 13v2.5a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h2M10 6.5h3.5a2 2 0 0 1 2 2v2L21 7.5v9" />
      <path d="M3 3l18 18" />
    </CallIcon>
  );
}

function HangUpGlyph({ size }: { size?: number }) {
  return (
    <CallIcon size={size}>
      <path d="M3 14.5v-2a2 2 0 0 1 1.2-1.8 19 19 0 0 1 15.6 0 2 2 0 0 1 1.2 1.8v2l-4 1-1-3a12 12 0 0 0-8 0l-1 3Z" />
    </CallIcon>
  );
}

function MicOffGlyph({ size }: { size?: number }) {
  return (
    <CallIcon size={size}>
      <path d="M9 9V6a3 3 0 0 1 6 0v5a3 3 0 0 1-.5 1.7M5.5 11a6.5 6.5 0 0 0 10.4 5.2M18.5 11a6.5 6.5 0 0 1-.4 2.2M12 17.5V21M8.5 21h7" />
      <path d="M3 3l18 18" />
    </CallIcon>
  );
}

function FlipGlyph({ size }: { size?: number }) {
  return (
    <CallIcon size={size}>
      <path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5" />
    </CallIcon>
  );
}

export interface CallScreenProps {
  otherName: string;
  /** "Calling", "Connecting", "4:05", "Call ended". */
  status: string;
  /** A video call; false is voice only. */
  video: boolean;
  remote?: MediaStream | null;
  local?: MediaStream | null;
  /** What the other phone says about itself; a turned-off camera is otherwise black video. */
  theirCamera?: boolean;
  theirMic?: boolean;
  /** Mirror the preview: right for the front camera, wrong for the back one. */
  mirror?: boolean;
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
    otherName, status, video, remote, local, theirCamera = true, theirMic = true, mirror = true,
    muted, cameraOff, onMute, onCamera, onFlip, onHangUp, onReport, reporting, reportPanel, problem, minor,
  } = props;
  const showRemote = video && theirCamera && Boolean(remote?.getVideoTracks().length);
  const ref = useRef<HTMLDialogElement>(null);

  // A modal dialog: the page behind it is inert and focus stays inside. Esc and
  // the back gesture ask to close it; a call is never ended by accident that
  // way, so the request is refused, and a browser that closes it anyway has it
  // reopened. Hang-up is the only way out. The Escape key press is claimed too,
  // so the layers behind (the Talk bubble) do not close around the call.
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof el.showModal !== 'function') return;
    const keep = (event: Event) => event.preventDefault();
    const reopen = () => { if (el.isConnected && !el.open) el.showModal(); };
    el.addEventListener('cancel', keep);
    el.addEventListener('close', reopen);
    if (!el.open) el.showModal();
    return () => {
      el.removeEventListener('cancel', keep);
      el.removeEventListener('close', reopen);
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={`Call with ${otherName}`}
      data-call-screen
      onKeyDown={(event) => { if (event.key === 'Escape') event.preventDefault(); }}
      {...({ closedby: 'none' } as object)}
      className="m-0 h-full max-h-none w-full max-w-none overscroll-contain border-0 bg-[#0b1726] p-0 text-white open:flex open:flex-col backdrop:overflow-hidden backdrop:overscroll-contain"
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
              {!theirMic && <p className="flex items-center gap-1 text-sm text-white/70"><MicOffGlyph size={16} /> Muted</p>}
            </div>
          </div>
        )}
        {showRemote && !theirMic && (
          <p className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-black/50 px-2 py-1 text-xs"><MicOffGlyph size={14} /> Muted</p>
        )}
        {video && local && !cameraOff && (
          <StreamVideo
            stream={local}
            muted
            className={`absolute bottom-3 right-3 h-36 w-24 rounded-xl object-cover ring-2 ring-white/30 ${mirror ? '[transform:scaleX(-1)]' : ''}`}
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
    </dialog>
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
  // Non-modal: the page stays usable while it rings. A manual popover puts it
  // in the top layer, above every panel, without stealing focus.
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof el.showPopover === 'function') { if (!el.matches(':popover-open')) el.showPopover(); }
    else if (!el.open) el.show();
  }, []);

  return (
    <dialog
      ref={ref}
      {...({ popover: 'manual' } as object)}
      aria-label={`${otherName} is calling`}
      data-incoming-call
      className="inset-x-3 bottom-auto top-3 mx-auto mb-0 mt-[max(0.75rem,env(safe-area-inset-top))] w-auto max-w-md rounded-2xl border-0 bg-[#0b1726] p-4 text-white lift-3 ring-1 ring-white/10"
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
    </dialog>
  );
}
