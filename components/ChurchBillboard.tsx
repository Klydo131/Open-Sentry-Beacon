'use client';

import Link from 'next/link';
import { useDemo } from '@/lib/demo/store';
import { Card } from '@/components/ui';
import { isPlanPost, planNotices } from '@/lib/home-plans';
import { HomeBoard, postedWhen, type BoardItem } from '@/components/HomeBoard';
import { HomeTogether } from '@/components/HomeTogether';
import { HomeWelcome } from '@/components/HomeWelcome';
import { ChurchUpdates } from '@/components/ChurchUpdates';
import { DiscoverRow, type AppShelf } from '@/components/DiscoverRow';
import { readSampleApps, writeSampleApps } from '@/lib/discover';

// The tutorial's own apps, added by its sample Admin or Executive Director,
// kept in this browser like everything else in the tutorial.
const SAMPLE_SHELF: AppShelf = {
  list: async () => readSampleApps().map((a) => ({ ...a, id: a.url })),
  add: async (l) => {
    const now = readSampleApps();
    if (now.some((a) => a.url === l.url)) throw new Error('That app is already on Discover.');
    writeSampleApps([...now, { title: l.title, url: l.url, about: l.about }]);
  },
  remove: async (id) => writeSampleApps(readSampleApps().filter((a) => a.url !== id)),
};
import { postsVisibleTo } from '@/components/Blog';
import { NAVY, GOLD } from '@/lib/brand';
import {
  churchFeed,
  upcomingCount,
  ANNOUNCEMENTS,
  isPrivileged,
  pendingSignups,
  deskFor,
} from '@/lib/activity';

// The church home billboard — the first thing every account sees.
//
// Shape borrowed from a team workspace: a wide masthead, then a stream of what
// is happening across the church, with the same shared board for everyone. The
// privileged strip (Admin / Executive) sits above the stream because for those
// two roles the church is a thing to run, not only to watch — but the
// stream below it is byte-for-byte the same board a seeker sees, and it names no
// one's private journey.

const TONE_RING: Record<string, string> = {
  milestone: '#7FB03A',
  welcome: '#2F80ED',
  meeting: '#E8B84B',
  prayer: '#9B6DD6',
  announce: '#5B6675',
};

export function ChurchBillboard() {
  const { db, currentUser, recordBlogView } = useDemo();
  const me = currentUser!;
  // THE BILLBOARD (7 October 2026): the church's notices and what people have
  // written, as pictures, before anything else. See components/HomeBoard.tsx.
  const nameOf = (id: string) => db.profiles.find((p) => p.id === id)?.full_name ?? 'Someone';
  const visible = postsVisibleTo(db, me.id);
  // A shared plan is an announcement on Home, never a blog post (lib/home-plans.ts).
  const notices: BoardItem[] = [...planNotices(visible), ...ANNOUNCEMENTS.map((a): BoardItem => ({
    key: a.id, kind: 'notice', title: a.title, byline: a.when, text: a.body, icon: a.icon,
  }))];
  const posts: BoardItem[] = visible
    .filter((p) => !isPlanPost(p.title))
    .slice()
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 12)
    .map((p) => ({
      key: p.id,
      kind: 'post',
      title: p.title,
      byline: `${nameOf(p.author_id)} · ${postedWhen(p.created_at)}`,
      text: p.body,
      media: p.media,
      onOpen: () => recordBlogView(p.id),
    }));
  const feed = churchFeed(db).slice(0, 12);
  const coming = upcomingCount(db);
  const privileged = isPrivileged(me.role);
  const pending = privileged ? pendingSignups(db) : [];
  const desk = deskFor(me.role);

  return (
    <div className="space-y-6">
      {/* The greeting, the church's name and counts, and the quick links. */}
      <HomeWelcome name={me.full_name} churchName={db.church_name}>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 sm:gap-2" data-home-counts>
          <Chip label={`${coming} conversation${coming === 1 ? '' : 's'} this week`} />
          <Chip
            label={`${
              db.profiles.filter((p) => p.role === 'ds' && p.is_approved).length
            } Explorers walking`}
          />
          <Chip
            label={`${
              db.profiles.filter((p) => p.role === 'dm' && p.is_approved).length
            } Guides`}
          />
        </div>
      </HomeWelcome>

      <HomeBoard name="notices" heading="📌 Announcements" items={notices} />
      <HomeBoard
        name="posts"
        heading="✍️ From the blog"
        items={posts}
        more={<Link href="/church?room=blogs" className="tap-link text-sm font-semibold text-room underline underline-offset-2">All posts</Link>}
      />

      {/* Sample stories here: the tutorial never asks the network for anything. */}
      <HomeTogether />

      <DiscoverRow shelf={SAMPLE_SHELF} canManage={privileged} />

      <ChurchUpdates sample />

      {/* Privileged strip — Admin / Executive. */}
      {privileged && (
        <div
          className="rounded-2xl border-2 bg-white p-5 shadow-sm"
          style={{ borderColor: `${GOLD}66` }}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-navy">
              🛠️ For you to action
            </h2>
            {desk && (
              <Link
                href={desk.href}
                className="tap-link text-sm font-semibold text-navy underline underline-offset-2"
              >
                {desk.label} →
              </Link>
            )}
          </div>
          {pending.length === 0 ? (
            <p className="text-gray-500">
              Nothing waiting. The church is all caught up. 🎉
            </p>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-gray-500">
                {pending.length} new sign-up{pending.length === 1 ? '' : 's'} need
                {pending.length === 1 ? 's' : ''} a decision.
              </p>
              {pending.slice(0, 4).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-3 rounded-xl bg-gray-50 p-3"
                >
                  <span
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold text-white"
                    style={{ backgroundColor: NAVY }}
                  >
                    {s.name
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .slice(0, 2)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-navy">{s.name}</p>
                    <p className="truncate text-sm text-gray-500">
                      {s.city ? `${s.city} · ` : ''}
                      {s.when}
                    </p>
                  </div>
                  {/* One gate, one word. The Church Board used to endorse
                      before an admin approved; the board is not an account any
                      more and approves missionaries off the app, so what is left
                      is a single admin decision. */}
                  <span
                    className="shrink-0 rounded-full px-3 py-1 text-xs font-bold"
                    style={{ backgroundColor: '#DBEAFE', color: '#1E40AF' }}
                  >
                    Approve
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* The live stream. */}
      <div>
        <h2 className="mb-3 text-xl font-bold text-room">🔔 Latest across the church</h2>
        {feed.length === 0 ? (
          <Card className="p-6 text-center text-gray-500">
            Nothing yet. As the church moves, it shows up here.
          </Card>
        ) : (
          <div className="space-y-2">
            {feed.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-3 rounded-2xl border-l-4 bg-white p-4 shadow-sm"
                style={{ borderLeftColor: TONE_RING[item.tone] ?? '#5B6675' }}
              >
                <span className="text-xl" aria-hidden>
                  {item.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-navy">{item.title}</p>
                  {item.detail && (
                    <p className="text-sm text-gray-500">{item.detail}</p>
                  )}
                </div>
                <span className="shrink-0 text-xs text-gray-500">
                  {item.whenLabel}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Chip({ label }: { label: string }) {
  return (
    <span className="text-sm font-semibold text-white/80 sm:rounded-full sm:bg-white/10 sm:px-3 sm:py-1.5 sm:text-white/90">
      {label}
    </span>
  );
}
