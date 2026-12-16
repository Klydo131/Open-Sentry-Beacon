'use client';

// The tutorial's call: the real call screen, with nobody on the other end.
//
// The sample church has no backend, so nothing rings anywhere and no camera
// or microphone is asked for. It shows a newcomer where everything is -- the
// Report button at the top, hang-up at the bottom, what is kept -- before they
// ever make a real call.

import { useEffect, useState } from 'react';
import { CallScreen } from '@/components/talk/CallScreen';
import { callClock } from '@/lib/talk/call-engine';

export function DemoCall({ otherName, video, onClose }: { otherName: string; video: boolean; onClose: () => void }) {
  const [since, setSince] = useState(0);
  const [, tick] = useState(0);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [reporting, setReporting] = useState(false);

  useEffect(() => {
    const answer = setTimeout(() => setSince(Date.now()), 2000);
    const clock = setInterval(() => tick((n) => n + 1), 1000);
    return () => { clearTimeout(answer); clearInterval(clock); };
  }, []);

  return (
    <CallScreen
      otherName={otherName}
      status={since ? callClock(Date.now() - since) : 'Calling'}
      video={video}
      muted={muted}
      cameraOff={cameraOff}
      onMute={() => setMuted((m) => !m)}
      onCamera={() => setCameraOff((c) => !c)}
      onHangUp={onClose}
      onReport={() => setReporting((r) => !r)}
      reporting={reporting}
      reportPanel={
        <div className="space-y-3 text-sm">
          <p className="font-bold text-navy">Report {otherName}</p>
          <p>On a real call, this is the same report form as in the conversation. It goes to your church&apos;s Directors, and the person you report is not told.</p>
          <button type="button" onClick={() => setReporting(false)} className="tap rounded-full bg-navy px-4 font-semibold text-white">
            Back to the call
          </button>
        </div>
      }
      problem="This is the tutorial: nobody is really called, and no camera or microphone is used."
    />
  );
}
