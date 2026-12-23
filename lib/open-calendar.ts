// One way to say "show me my calendar", from anywhere. The calendar is a card
// in the side panel (components/CalendarCard.tsx): on a phone or a pad the
// panel opens, on a computer the card is scrolled to. A window event, for the
// reasons in lib/open-bell.ts.

const EVENT = 'beacon:open-calendar';

export function openCalendar(): void {
  window.dispatchEvent(new CustomEvent(EVENT));
}

/** Listen for {@link openCalendar}. Returns the unsubscribe, for an effect. */
export function onOpenCalendar(run: () => void): () => void {
  window.addEventListener(EVENT, run);
  return () => window.removeEventListener(EVENT, run);
}
