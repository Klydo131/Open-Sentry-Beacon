// Turning the Music room on its side, or upright again, from a button, for a
// phone whose own rotation is locked. A browser allows it only full screen, or in the
// installed app; an iPhone does not allow it at all, and there the person
// turns the phone. The layout itself is only CSS (app/globals.css, THE ROOM
// ON ITS SIDE) and follows the phone however it was turned.

/** On its side, or upright. */
export type Way = 'landscape' | 'portrait';

type Turning = ScreenOrientation & { lock?: (to: Way) => Promise<void> };

const UPRIGHT_KEY = 'beacon:music-upright';

/** The app on a phone's home screen: it may turn without anybody pressing anything. */
export function isInstalledPhone(): boolean {
  return window.matchMedia('(pointer: coarse) and (max-width: 560px)').matches
    && window.matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches;
}

/** Whether somebody has asked for the room upright on this phone. */
export function keptUpright(): boolean {
  try { return localStorage.getItem(UPRIGHT_KEY) === '1'; } catch { return false; }
}
export function keepUpright(yes: boolean): void {
  try { if (yes) localStorage.setItem(UPRIGHT_KEY, '1'); else localStorage.removeItem(UPRIGHT_KEY); } catch { /* a convenience only */ }
}

/** Turn the page, and hold it there. False when this phone will not do it for us. */
export async function turnTo(way: Way, fullScreen = true): Promise<boolean> {
  const screenTurn = (typeof screen === 'undefined' ? undefined : screen.orientation) as Turning | undefined;
  if (!screenTurn?.lock) return false;
  try {
    await screenTurn.lock(way);
    return true;
  } catch { /* not the installed app: full screen first */ }
  if (!fullScreen) return false;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await screenTurn.lock(way);
    return true;
  } catch {
    turnBack();
    return false;
  }
}

/** Let the phone turn as it likes again. */
export function turnBack(): void {
  try { screen.orientation?.unlock?.(); } catch { /* it was not locked */ }
  if (typeof document !== 'undefined' && document.fullscreenElement === document.documentElement) void document.exitFullscreen().catch(() => {});
}
