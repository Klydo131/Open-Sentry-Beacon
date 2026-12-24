// When the next appointment is, in the words somebody would use for it, and the
// same hour a week on.

const WEEK = 7 * 24 * 60 * 60 * 1000;

/** "Today at 7:00 PM", "Tomorrow at …", "Friday at …" within the week, else the date. */
export function dayWords(iso: string, now = new Date()): string {
  const at = new Date(iso);
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(at) - day(now)) / 86_400_000);
  const clock = at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (days === 0) return `Today at ${clock}`;
  if (days === 1) return `Tomorrow at ${clock}`;
  if (days > 1 && days < 7) return `${at.toLocaleDateString([], { weekday: 'long' })} at ${clock}`;
  return `${at.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}, ${clock}`;
}

/** The same weekday and hour, the first week from `iso` that is still to come. */
export function weekOn(iso: string, now = new Date()): Date {
  const at = new Date(iso);
  const weeks = Math.max(1, Math.floor((now.getTime() - at.getTime()) / WEEK) + 1);
  // By the calendar, not by adding hours: the clocks may change in between.
  at.setDate(at.getDate() + 7 * weeks);
  return at;
}
