'use client';

// Ten minutes at home, for every role on both halves of the app. It reads and
// writes nothing of the church's, so the two halves draw the same thing.

import { AppShell } from '@/components/AppShell';
import { LiveAppShell } from '@/components/LiveAppShell';
import { HomeWorship } from '@/components/home-worship/HomeWorship';
import { useIsLive } from '@/lib/tutorial';
import type { Role } from '@/lib/types';

const EVERYONE: Role[] = ['executive', 'admin', 'dm', 'ds'];

export default function TogetherPage() {
  if (useIsLive()) return <LiveAppShell allow={EVERYONE}><HomeWorship /></LiveAppShell>;
  return <AppShell allow={EVERYONE}><HomeWorship /></AppShell>;
}
