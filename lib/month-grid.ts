// The days of a month as a calendar draws them: whole weeks, Sunday first, so
// the Sabbath closes each one.

export const dayKeyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function monthGrid(year: number, month: number): Date[] {
  const first = new Date(year, month, 1);
  const lead = first.getDay();
  const days = new Date(year, month + 1, 0).getDate();
  // By the calendar and not by adding hours, so no day is doubled when the clocks change.
  return Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => new Date(year, month, 1 - lead + i));
}
