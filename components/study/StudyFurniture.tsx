'use client';

// The things that make the study room look like a study.
//
// ASKED FOR on 20 October 2026: a shelf of books over the bookcase, a reading
// lamp over the desk, and a ribbon bookmark on the open page. On 16 November
// 2026 the room was asked to look finished rather than drawn, and the shelf and
// the lamp went; the ribbon on the page you are writing on stays.
//
// DRAWN HERE, INLINE, AND NOTHING ELSE. No image is downloaded (the room must
// open with no signal), nothing here can be tapped or read aloud (each is
// aria-hidden and pointer-events: none in study-shell.css), and each is only
// drawn where there is room for it, so a 360px phone gives every pixel to the
// writing.

/** A ribbon bookmark, at the top of the page you are writing on. */
export function Ribbon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 18 56" className={`sr-furniture ${className}`} aria-hidden="true" focusable="false">
      <path d="M0 0 H18 V56 L9 48 L0 56 Z" fill="#8f2d2d" />
      <path d="M2 0 V50" stroke="#b5483f" strokeWidth="1" opacity="0.7" />
    </svg>
  );
}

/** A book with a cross on its cover, for the Bible button. */
export function BibleGlyph({ size = 17 }: { size?: number }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
      strokeLinecap="round" strokeLinejoin="round" className="inline-block shrink-0" aria-hidden="true" focusable="false"
    >
      <path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6.5A1.5 1.5 0 0 1 5 19.5V4a1 1 0 0 1 1-1z" />
      <path d="M12 7v8M9.5 9.8h5" />
    </svg>
  );
}
