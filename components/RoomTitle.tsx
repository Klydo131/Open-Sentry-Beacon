'use client';

// The browser tab says which room is open. Every page used to be named only
// after the app, so tabs, history and a screen reader could not tell them apart.
// The room and never a person: a tab can be seen over somebody's shoulder.

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { APP_NAME } from '@/lib/brand';

const ROOMS: Record<string, string> = {
  church: 'Home', home: 'Home', dm: 'My Explorers', ds: 'My Journey', talk: 'Talk', office: 'Office',
  sabbath: 'This Sabbath', study: 'Study Room', music: 'Music', library: 'My Files', profile: 'Profile',
  mail: 'Mail', admin: 'Admin', cases: 'Admin Reports', publish: 'Publish', settings: 'Settings', menu: 'Menu',
  password: 'Password', login: 'Sign in', signup: 'Create an account', join: 'Your invitation', guilds: 'Guild Room',
};

export function RoomTitle() {
  const room = ROOMS[(usePathname() ?? '').split('/')[1] ?? ''];
  useEffect(() => {
    if (!room) return;
    const want = `${room} · ${APP_NAME}`;
    const name = () => { if (document.title !== want) document.title = want; };
    name();
    // The page's own name can arrive after the room does, and on some pages
    // outside <head>, so the whole document is watched for it.
    const watch = new MutationObserver(name);
    watch.observe(document, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, [room]);
  return null;
}
