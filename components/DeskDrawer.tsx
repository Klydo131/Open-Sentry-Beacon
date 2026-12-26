'use client';

// The desk (My office, or My room for an Explorer), as a drawer on a phone or a
// pad.
//
// ---------------------------------------------------------------------------
// ASKED FOR ON 30 SEPTEMBER 2026, with a screenshot of a phone scrolled past
// the page into My office, On the desk, Pocket and Player: 
//
// Below 1280px the desk used to stack UNDER the page, so every page on a phone
// was the page and then a second page of desk that nobody had asked for. It is
// a drawer there now: a small tab on the right edge opens it, the arrows inside
// put it away, and a swipe in from the right edge does the same as the tab.
// It starts closed. From 1280px nothing changes: the desk is the column beside
// the page it has always been, and this component steps out of the way
// entirely (`display: contents`, globals.css `.desk-drawer`).
//
// THE SWIPE IS A SHORTCUT, THE TAB IS THE WAY. Android's gesture navigation
// claims both edges of the screen for Back, so an edge swipe there may be taken
// by the phone before the app sees it. Nobody has to know the swipe exists.
// ---------------------------------------------------------------------------
//
// ON A COMPUTER IT CAN BE TUCKED AWAY TOO. Asked for on 12 November 2026. From 1280px the column has its own ››› at the top. Pressed, the
// desk becomes the drawer it is on a pad (the cabinet tab, the swipe, Escape)
// and the page takes the whole width; the drawer's pin puts it back beside the
// page. The choice is this device's, kept under DESK_TUCKED_KEY and put on
// <html> before paint (lib/look-before-paint.ts) so the column never flashes.

import { useEffect, useRef, useState } from 'react';
import { onOpenCalendar } from '@/lib/open-calendar';

/** This device chose to keep the desk in its drawer on a computer too. */
export const DESK_TUCKED_KEY = 'beacon-desk-tucked';

function setTucked(on: boolean) {
  try {
    if (on) localStorage.setItem(DESK_TUCKED_KEY, '1');
    else localStorage.removeItem(DESK_TUCKED_KEY);
  } catch { /* storage refused: it still applies until the page is left */ }
  if (on) document.documentElement.dataset.deskTucked = '1';
  else delete document.documentElement.dataset.deskTucked;
}

/** How far in from the right edge a swipe may start, and how far it must go. */
const EDGE = 24;
const PULL = 48;

export function DeskDrawer({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const tab = useRef<HTMLButtonElement>(null);
  // Whether the desk is the column beside the page rather than a drawer, as
  // the stylesheet decided it (from 1280px, or 1680px on the Music page): read
  // from the page, not worked out again here from the window's width.
  const asColumn = () => !!panel.current && getComputedStyle(panel.current).display === 'contents';

  // A swipe in from the right edge opens it; a swipe to the right on the open
  // drawer closes it. Horizontal only: a thumb scrolling the page down that
  // drifts sideways is not asking for anything.
  useEffect(() => {
    let startX = 0;
    let startY = 0;
    let tracking: 'open' | 'close' | null = null;
    const start = (event: TouchEvent) => {
      if (asColumn()) return;
      const t = event.touches[0];
      startX = t.clientX;
      startY = t.clientY;
      if (!open && t.clientX >= window.innerWidth - EDGE) tracking = 'open';
      else if (open && panel.current?.contains(event.target as Node)) tracking = 'close';
      else tracking = null;
    };
    const end = (event: TouchEvent) => {
      if (!tracking) return;
      const t = event.changedTouches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (tracking === 'open' && dx < -PULL) setOpen(true);
        if (tracking === 'close' && dx > PULL) setOpen(false);
      }
      tracking = null;
    };
    document.addEventListener('touchstart', start, { passive: true });
    document.addEventListener('touchend', end, { passive: true });
    return () => {
      document.removeEventListener('touchstart', start);
      document.removeEventListener('touchend', end);
    };
  }, [open]);

  // Somebody asked for their calendar, which is in here.
  useEffect(() => onOpenCalendar(() => { if (!asColumn()) setOpen(true); }), []);

  // Escape puts it away, and the keyboard goes back to the tab that opened it.
  useEffect(() => {
    if (!open) return;
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); tab.current?.focus(); }
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [open]);

  // The page behind stays where it was: while the drawer is open the page does
  // not scroll under a thumb that is scrolling the desk.
  useEffect(() => {
    if (!open) return;
    const wasOverflow = document.body.style.overflow;
    if (!asColumn()) document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = wasOverflow; };
  }, [open]);

  return (
    <>
      {/* THE MINI CABINET WITH ITS ARROWS, on the right edge, below 1280px. */}
      <button
        ref={tab}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-label={`Open ${label}`}
        data-desk-tab
        className="desk-tab no-print fixed right-0 z-40 flex w-9 max-sm:w-4 flex-col items-center gap-1 rounded-l-xl bg-navy py-2.5 text-white lift-3 xl:hidden"
      >
        <span className="grid max-sm:scale-75"><CabinetGlyph /></span>
        {/* On a phone the tab lives in the page's own margin, so it covers no
            words: no arrows, and a little more to press than is drawn. */}
        <span aria-hidden className="text-[11px] font-extrabold leading-none tracking-tighter max-sm:hidden">‹‹‹</span>
        <span aria-hidden className="absolute inset-y-0 -left-2 w-2 sm:hidden" />
      </button>

      {/* The page behind, dimmed; a tap on it puts the drawer away. */}
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        data-desk-backdrop
        className={`desk-backdrop no-print fixed inset-0 z-[44] bg-black/30 xl:hidden ${open ? 'desk-backdrop-on' : ''}`}
      />

      <div
        ref={panel}
        className="desk-drawer"
        data-open={open ? 'true' : 'false'}
        data-desk-drawer
        role="region"
        aria-label={label}
        // A link in it goes to a page, which may be the one behind the drawer.
        onClick={(e) => { if ((e.target as HTMLElement).closest('a[href^="/"]')) setOpen(false); }}
      >
        {/* THE ARROWS THAT PUT IT AWAY, on the side it came in from. The card
            under them already says "My office", so the bar does not. */}
        <div className="desk-drawer-head xl:hidden">
          <button
            type="button"
            onClick={() => { setOpen(false); tab.current?.focus(); }}
            aria-label={`Put ${label} away`}
            data-desk-close
            className="tap-sm flex items-center rounded-full bg-navy px-3 text-sm font-extrabold tracking-tighter text-white"
          >
            ›››
          </button>
          <p className="sr-only">{label}</p>
          {/* Only on a computer that tucked it away: back beside the page. */}
          <button
            type="button"
            onClick={() => { setOpen(false); setTucked(false); }}
            data-desk-pin
            className="desk-pin tap-sm items-center rounded-full bg-white px-3 text-sm font-semibold text-navy ring-1 ring-navy/20"
          >
            Keep beside the page
          </button>
        </div>
        {children}
      </div>
    </>
  );
}

/**
 * The column's own ››› on a computer: tucks the desk into its drawer for a
 * full-width page. Drawn at the top of the desk (components/RoomRails.tsx),
 * because from 1280px the drawer has no box of its own to hold it.
 */
export function DeskTuck({ label }: { label: string }) {
  return (
    <div className="desk-tuck-row">
      <button
        type="button"
        onClick={() => {
          setTucked(true);
          document.querySelector<HTMLButtonElement>('[data-desk-tab]')?.focus();
        }}
        aria-label={`Tuck ${label} away for a full-width page`}
        title="Tuck away for a full-width page"
        data-desk-tuck
        className="tap-sm flex items-center gap-1 rounded-full bg-navy px-3 text-sm font-semibold text-white"
      >
        Full width <span aria-hidden className="font-extrabold tracking-tighter">›››</span>
      </button>
    </div>
  );
}

/** A small filing cabinet: two drawers and their handles. */
function CabinetGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M5 12h14M10 7.5h4M10 16.5h4" />
    </svg>
  );
}
