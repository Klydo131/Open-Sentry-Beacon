'use client';

// The way into planning an appointment, kept behind one button so the next one
// is what the card opens on. The live app and the tutorial both draw it.

export function PlanTime({ again, onPlan, onAgain }: {
  /** The same time a week on, when there has been one to repeat. */
  again?: Date | null;
  onPlan: () => void;
  onAgain: () => void;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2" data-plan-time>
      <button type="button" onClick={onPlan} className="tap rounded-xl bg-navy px-5 font-bold text-white">
        Plan a time
      </button>
      {again && (
        <button type="button" onClick={onAgain} data-same-time
          className="tap rounded-xl bg-white px-4 text-left font-semibold leading-tight text-navy ring-1 ring-navy/15">
          Same time a week on
          <span className="block text-sm font-normal text-gray-600">
            {again.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
          </span>
        </button>
      )}
    </div>
  );
}
