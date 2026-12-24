// How you are kept safe, on one page anybody can read in two minutes.
//
// 24 December 2026. The full notice (app/privacy) is long because the law asks
// it to be, and studies of notices find that few people read one to the end.
// This is what a member, a parent or a church board asks first. Each line is
// something the app does today and a check proves (docs/SECURITY-LAYERS.md);
// what it cannot do is said as plainly. Change a line only with the thing itself.

import type { Metadata } from 'next';
import Link from 'next/link';
import { APP_NAME, APP_SHORT_NAME } from '@/lib/brand';
import { SentryBeaconMark } from '@/components/SentryBeaconMark';

export const metadata: Metadata = { title: `How you are kept safe · ${APP_NAME}` };

const DOES: [string, string, string][] = [
  ['🔒', 'Your messages are between you and your Guide', 'No other account can open them, not even a church leader’s. The server refuses, whatever the screen shows. A leader reads a message only when one of you reports it.'],
  ['✉️', 'Nobody walks in', 'People join only by invitation. There is no public sign-up, and no public list of members.'],
  ['👀', 'Leaders see dates and counts, not words', 'They can see that you and your Guide were in touch on Tuesday. They cannot see what was said.'],
  ['📍', 'Photos lose their location', 'Where a photo was taken is removed before it is stored. Only evidence in a safety report is kept exactly as given.'],
  ['🧒', 'Under 18s join with a parent or guardian', 'A date of birth is asked for so that nobody under 18 joins without that consent.'],
  ['🗑️', 'You can take your information, or have it deleted', 'Download a copy from your profile at any time. When an account is deleted its contents go at once, except safety reports and the record that it was removed.'],
];

const CANNOT = [
  'Messages are encrypted on the way and where they are stored, but not end to end. The few people who run your church’s database could reach them outside the app. Your church decides who they are.',
  'It cannot protect a phone that is left unlocked, or a password that is shared.',
  'No app can promise that nothing will ever go wrong. If your information is exposed in a way that could harm you, your church must tell you.',
];

const YOU = [
  ['Use a long password you use nowhere else.', 'Four ordinary words that have nothing to do with you are easy to remember and hard to guess.'],
  ['Turn on two-step sign-in.', 'It is on the Password page in Settings. In one large study it cut the risk of a break-in by 99%.'],
  ['Never give anybody your code or password.', 'Nobody from your church needs them, and nobody will ask.'],
  ['Lost your phone?', 'On another device, open the Password page and press Sign out everywhere else.'],
];

const card = 'rounded-2xl bg-white p-5 ring-1 ring-black/5';

export default function SafetyPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="look-hero px-4 py-8 text-center">
        <div className="mx-auto flex max-w-2xl flex-col items-center">
          <SentryBeaconMark size={48} />
          <h1 className="mt-3 text-3xl font-extrabold">How you are kept safe</h1>
          <p className="mt-1 text-white/90">Two minutes, in plain words.</p>
        </div>
      </div>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
        <section aria-labelledby="does">
          <h2 id="does" className="mb-3 text-xl font-bold text-navy">What {APP_SHORT_NAME} does</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {DOES.map(([mark, title, words]) => (
              <li key={title} className={card}>
                <p className="text-2xl" aria-hidden>{mark}</p>
                <h3 className="mt-1 text-lg font-bold leading-snug text-navy">{title}</h3>
                <p className="mt-1 text-gray-600">{words}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid gap-8 lg:grid-cols-2">
          <section aria-labelledby="you" className={card}>
            <h2 id="you" className="text-xl font-bold text-navy">What you can do</h2>
            <ol className="mt-3 space-y-3">
              {YOU.map(([title, words], i) => (
                <li key={title} className="flex gap-3">
                  <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy text-sm font-bold text-white">{i + 1}</span>
                  <p className="text-gray-600"><strong className="text-navy">{title}</strong> {words}</p>
                </li>
              ))}
            </ol>
          </section>
          <section aria-labelledby="cannot" className={card}>
            <h2 id="cannot" className="text-xl font-bold text-navy">What it cannot promise</h2>
            <ul className="mt-3 list-disc space-y-3 pl-5 text-gray-600">
              {CANNOT.map((words) => <li key={words}>{words}</li>)}
            </ul>
          </section>
        </div>

        <section aria-labelledby="leaders" className={card}>
          <h2 id="leaders" className="text-xl font-bold text-navy">If you answer for a church</h2>
          <p className="mt-2 text-gray-600">
            You need not take this page’s word for it. The app’s code is public, so anybody you trust can read it.
            Every change has to pass the same checks before it is published, and known flaws in the parts it is built
            from are looked for each time. Ask whoever runs your copy for the one-page guide for leaders, which lists what to
            ask them.
          </p>
        </section>

        <nav aria-label="More" className="flex flex-wrap justify-center gap-x-6 gap-y-2 pb-10">
          {[['/privacy', 'The full privacy notice'], ['/faq', 'Questions people ask'], ['/', `Back to ${APP_SHORT_NAME}`]].map(([href, words]) => (
            <Link key={href} href={href} className="tap-sm inline-flex items-center font-semibold text-navy underline underline-offset-4">{words}</Link>
          ))}
        </nav>
      </main>
    </div>
  );
}
