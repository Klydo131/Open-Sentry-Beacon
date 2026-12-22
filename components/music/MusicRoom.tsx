'use client';

// The Music room: for everybody who sings, plays, or only listens.
//
// Asked for on 4 October 2026. Six
// folders, one per job:
//
//   Listen     the media player, playlists and calming sounds, moved here
//              from My Files (which keeps a Play button on each file)
//   Tuner      which note you are singing or playing, and how far off
//   Conductor  a metronome that beats the pattern a conductor's hand draws
//   Pieces     a photo of a page made clean, and a score file played part by
//              part so a singer can learn theirs
//   Play       a keyboard; with Advanced, chords in any key and a beat maker
//              (asked for on 5 October 2026.)
//   Learn      lessons, hymns and games at the piano, on the sheet itself
//              (asked for on 22 December 2026)
//
// EVERYTHING HAPPENS ON THE PHONE. Nothing in this room talks to the church's
// database or to anybody else: the microphone is measured and thrown away, a
// photo is straightened on the phone, a score is read on the phone, and what
// is kept is kept on the phone. tests/the-music-room.mjs holds that line.
//
// ONE FOLDER AT A TIME, ON PURPOSE. Leaving the Tuner unmounts it, and that
// is what releases the microphone; leaving the Conductor stops its clicks.
// The hooks also stop themselves when the phone locks or the app goes to the
// background, so nothing here keeps listening or ticking in a pocket.

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRoom, type Room } from '@/components/Rooms';
import { MusicStage } from '@/components/music/MusicStage';
import { Listen } from '@/components/music/Listen';
import { BeaconSpinner } from '@/components/BeaconLoader';
import type { RoomTheme } from '@/lib/room-theme';
import type { ConductSet } from '@/components/music/PieceExplained';

// ONLY LISTEN IS IN THE PAGE ITSELF. The other folders (the pitch
// finder, the score and zip readers, the scanner) are fetched when the room
// has finished opening, while the phone is idle, so opening Music costs no
// more than opening any other room. Fetched, not merely deferred: the
// service worker keeps what is fetched, so once the room has been opened
// with a signal every folder opens with none.
const loadTuner = () => import('@/components/music/TunerPanel').then((m) => m.TunerPanel);
const loadConductor = () => import('@/components/music/ConductorPanel').then((m) => m.ConductorPanel);
const loadPieces = () => import('@/components/music/PiecesPanel').then((m) => m.PiecesPanel);
const loadPlay = () => import('@/components/music/PlayPanel').then((m) => m.PlayPanel);
const loadLearn = () => import('@/components/music/LearnPanel').then((m) => m.LearnPanel);
const opening = () => <BeaconSpinner inline label="Opening" />;
const TunerPanel = dynamic(loadTuner, { ssr: false, loading: opening });
const ConductorPanel = dynamic(loadConductor, { ssr: false, loading: opening });
const PiecesPanel = dynamic(loadPieces, { ssr: false, loading: opening });
const PlayPanel = dynamic(loadPlay, { ssr: false, loading: opening });
const LearnPanel = dynamic(loadLearn, { ssr: false, loading: opening });

const ROOMS: Room[] = [
  { id: 'listen', label: 'Listen' },
  { id: 'learn', label: 'Learn' },
  { id: 'tuner', label: 'Tuner' },
  { id: 'conductor', label: 'Conductor' },
  { id: 'pieces', label: 'Pieces' },
  { id: 'play', label: 'Play' },
];

export function MusicRoom({ theme }: { theme?: RoomTheme }) {
  const [room, choose] = useRoom(ROOMS, 'beacon:music-room');
  // A piece's time and tempo, handed from Pieces to the Conductor by "Conduct this piece".
  const [conduct, setConduct] = useState<ConductSet | null>(null);

  useEffect(() => {
    const warm = () => {
      void loadTuner().catch(() => {});
      void loadConductor().catch(() => {});
      void loadPieces().catch(() => {});
      void loadPlay().catch(() => {});
      void loadLearn().catch(() => {});
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(warm, { timeout: 4000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(warm, 1500);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div className="space-y-5" data-music-room>
      <div>
        <div className="music-head mb-3 min-w-0">
          <h1 className="text-3xl font-extrabold text-room">🎵 Music</h1>
          <p className="mt-1 text-room-soft">
            For the choir and for anybody who loves music. Everything here works on this phone, and nothing is sent anywhere.
          </p>
        </div>
        <MusicStage room={room} onChoose={choose} />
      </div>
      {room === 'listen' && <Listen theme={theme} />}
      {room === 'learn' && <LearnPanel />}
      {room === 'tuner' && <TunerPanel />}
      {room === 'conductor' && <ConductorPanel preset={conduct} />}
      {room === 'pieces' && <PiecesPanel onConduct={(set) => { setConduct(set); choose('conductor'); }} />}
      {room === 'play' && <PlayPanel />}
    </div>
  );
}
