// The line under a name in a conversation: typing, Online, or when they were
// last here. Said the same way in the live app and the tutorial.

export interface Whereabouts {
  /** Whether I show mine. False: I am told nothing about them either. */
  shown: boolean;
  /** Hidden only for want of a birthday, and never asked. */
  ask?: boolean;
  online?: boolean;
  typing?: boolean;
  /** When they were last here, to the nearest five minutes. */
  seen?: string;
}

/** Older than yesterday is given as a day, never a clock time. Empty when there is nothing to say. */
export function whereaboutsLine(w: Whereabouts | null | undefined, now = new Date()): string {
  if (!w) return '';
  if (w.typing) return 'typing';
  if (w.online) return 'Online';
  if (!w.seen) return '';
  const at = new Date(w.seen);
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(now) - day(at)) / 86_400_000);
  const clock = at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (days <= 0) return `Last online ${clock}`;
  if (days === 1) return `Last online yesterday, ${clock}`;
  if (days < 7) return `Last online ${at.toLocaleDateString([], { weekday: 'long' })}`;
  return `Last online ${at.toLocaleDateString([], { day: 'numeric', month: 'short' })}`;
}
