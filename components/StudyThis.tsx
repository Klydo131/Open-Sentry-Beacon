'use client';

// "Study this": a lesson opened on a page of the reader's own Study Room, with
// questions to answer under it (lib/lesson-to-study.ts). Pressing it again
// opens the same page, never a second one.

import { useRouter } from 'next/navigation';
import { carryLesson, type CarriedLesson } from '@/lib/lesson-to-study';

export function StudyThis({ who, lesson, big = false }: {
  who: string;
  lesson: CarriedLesson;
  /** Beside a full-size button, the same size as it. */
  big?: boolean;
}) {
  const router = useRouter();
  return (
    <button
      type="button"
      data-study-this
      aria-label={`Study “${lesson.title}” in my Study Room`}
      onClick={() => { carryLesson(who, lesson); router.push('/study'); }}
      className={`bg-navy px-4 font-bold text-white ${big ? 'tap rounded-xl text-base' : 'tap-sm rounded-full text-sm'}`}
    >
      Study this
    </button>
  );
}
