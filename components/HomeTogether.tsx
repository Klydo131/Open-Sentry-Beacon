// The way into ten minutes at home (app/together), under the church's notices.
// It says the same thing every day and to everybody: no "you have not done
// today's", because nobody is counting.

import Link from 'next/link';
import { HomeGlyph } from '@/components/Glyph';

export function HomeTogether() {
  return (
    <Link href="/together" data-home-together
      className="lift-hover flex items-center gap-4 rounded-2xl bg-white p-4 text-navy shadow-sm ring-1 ring-black/5 sm:p-5">
      <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-900"><HomeGlyph size={24} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-bold">Ten minutes at home</span>
        <span className="block text-base text-gray-600">Sing, read, talk and pray together. Nothing to prepare.</span>
      </span>
    </Link>
  );
}
