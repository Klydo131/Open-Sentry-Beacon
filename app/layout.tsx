import type { Metadata, Viewport } from 'next';
import './globals.css';
// The app on a computer: rooms down the left, a light bar across the top.
// Classic's own, under every look; not a look (app/desktop-layout.css).
import './desktop-layout.css';
import './home.css';
import './themes/modern.css';
import './themes/beacon.css';
import './themes/study.css';
import './themes/focus.css';
// Frutiger Aero: what its looks share first, then each look's own.
import './themes/aero.css';
import './themes/aero-eco.css';
import './themes/aero-dark.css';
import './themes/aero-technozen.css';
import './themes/aero-dorfic.css';
import './themes/aero-colors.css';
// The looks other than Classic go here, each scoped to itself (lib/ui-themes.ts).
import { DemoProvider } from '@/lib/demo/store';
import { RoomTitle } from '@/components/RoomTitle';
import { ServiceWorker } from '@/components/ServiceWorker';
import { SelfHeal } from '@/components/SelfHeal';
import { StrayFileDrops } from '@/components/StrayFileDrops';
import { InstallPrompt } from '@/components/InstallPrompt';

import { AutoUpdate } from '@/components/AutoUpdate';
import { VersionWatch } from '@/components/VersionWatch';
import { FrozenCopy } from '@/components/FrozenCopy';
import { OnlineStatus } from '@/components/OnlineStatus';
import { LocaleProvider } from '@/lib/i18n';
import { BUILD_ID } from '@/lib/build-info';
import { APP_NAME, APP_SHORT_NAME, APP_DESCRIPTION } from '@/lib/brand';
import { INDEXABLE } from '@/lib/site-visibility';
import { LiveSessionProvider } from '@/lib/live/session';
import { TutorialModeProvider } from '@/lib/tutorial';
import { TutorialExtras } from '@/components/TutorialExtras';
import { LiveCalls } from '@/components/live/LiveCalls';
import { PlayerProvider } from '@/lib/player';
import { UiTheme } from '@/components/UiTheme';
import { LookBeforePaint } from '@/components/LookBeforePaint';
import { ResetLinkHandover } from '@/components/ResetLinkHandover';
import { TrustedTypesPolicy } from '@/components/TrustedTypesPolicy';

export const metadata: Metadata = {
  // The name comes from lib/brand.ts so a fork changes it in one place. It also
  // has to be distinct from any other Beacon you can install: an installed app
  // shows no address bar, so an ambiguous title is what leaves two identical
  // icons in a dock with no way to tell which is which.
  title: APP_NAME,
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: APP_SHORT_NAME },
  // THE ONE TAG THAT DECIDES WHETHER AN IPHONE INSTALL IS AN APP OR A BOOKMARK.
  //
  // `appleWebApp.capable: true` above no longer emits what its name says. Next
  // emits the STANDARDISED `mobile-web-app-capable` instead, and Safari has
  // never read that name -- it reads `apple-mobile-web-app-capable` and nothing
  // else. Verified against the built HTML rather than the docs: the head
  // carried `mobile-web-app-capable` and not one Apple-prefixed capable tag.
  //
  // WHAT THAT COSTS, and why it reads as "install is broken" rather than as a
  // missing tag. Without it, Add to Home Screen on an iPhone produces a
  // BOOKMARK: tapping the icon opens Safari, address bar and all. Nothing
  // errors. The person did everything right, got an icon, tapped it, and landed
  // in a browser -- so they report that the install does not work, and they are
  // describing it accurately.
  //
  // Safari 17.4+ reads `display: standalone` from the manifest and behaves
  // without this. Every iPhone below that -- which on a congregation's phones is
  // a great many of them -- needs the tag. Emitting both costs nothing.
  // NOINDEX BY DEFAULT, AND THIS IS DELIBERATE.
  //
  // A church deployment holds real people's names and conversations, and a
  // shared deep link that gets indexed is the cheapest possible data leak. So
  // the default is to stay out of every search engine, and a deployment that
  // genuinely wants to be found has to say so on purpose — BEACON_PUBLIC_SITE=1,
  // which is the showcase's case and almost never a church's.
  //
  // This emits <meta name="robots" content="…"> on every page, the most reliable
  // signal and the one independent of hosting. It is reinforced by app/robots.ts
  // and by the X-Robots-Tag header in next.config.mjs. All three used to be
  // changed by hand and told you so in a comment; they now read the same switch
  // from lib/site-visibility.ts, because "remember to change three files" is a
  // rule that gets followed twice out of three times.
  robots: {
    index: INDEXABLE,
    follow: INDEXABLE,
    nocache: !INDEXABLE,
    googleBot: { index: INDEXABLE, follow: INDEXABLE, noimageindex: !INDEXABLE },
  },
  // The build this page was rendered from, readable without opening Settings.
  // When someone reports "it did not update", the first question is which build
  // they are actually running, and asking a person to read a version string off
  // a settings screen is a slow way to find out.
  other: {
    'beacon-build': BUILD_ID,
    'apple-mobile-web-app-capable': 'yes',
  },
};

export const viewport: Viewport = {
  themeColor: '#1E2A4A',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // data-ui-theme: the look, Classic unless this device chose another.
    // Classic is the app as it is, matched by no rule (lib/ui-themes.ts).
    // The server cannot see the choice, so LookBeforePaint sets it in the
    // browser before the first frame; suppressHydrationWarning is for that
    // one attribute, which React would otherwise report as a mismatch.
    <html lang="en" data-ui-theme="classic" suppressHydrationWarning>
      <head>
        {/* What may be written into the page as HTML or loaded as a script:
            before any other script, so it is in place for all of them
            (lib/trusted-types.ts). */}
        <TrustedTypesPolicy />
        {/* A password-reset link that landed on the wrong page goes on to
            /new-password, before the sign-in client can consume it
            (lib/reset-link-handover.ts). */}
        <ResetLinkHandover />
        {/* This device's look, set before <body> exists, so before anything
            can be drawn (lib/look-before-paint.ts). */}
        <LookBeforePaint />
      </head>
      <body>
        {/* First thing in the body: it has to be listening before any
            bundle is requested, because a bundle failing to load is the signal
            it exists to catch. */}
        <SelfHeal />
        {/* A file let go where nothing takes files is ignored, rather than
            opened by the browser in place of the app. */}
        <StrayFileDrops />
        <LocaleProvider>
          <TutorialModeProvider>
            <DemoProvider>
              <LiveSessionProvider>
                {/* THE PLAYER LIVES HERE, ABOVE THE ROUTES, and that placement
                    is the whole feature rather than tidiness.

                    The small player in the right rail and the full one on the
                    library page are two views of one thing. Held inside the
                    app shell, as it was, the library page sat on a different
                    route with a different provider — so starting rainfall in
                    the rail and opening the library gave you a second, silent
                    player, and walking back cut the sound off. A layout above
                    both survives navigation between them, so the track keeps
                    running while you move around the app. */}
                <PlayerProvider>
                  {children}
                  {/* Calls live here for the same reason the player does: a
                      call has to survive moving between pages. */}
                  <LiveCalls />
                  <TutorialExtras />
                  <InstallPrompt />
                </PlayerProvider>
              </LiveSessionProvider>
            </DemoProvider>
          </TutorialModeProvider>

          <AutoUpdate />
          <VersionWatch />
          {/* Renders nothing at all unless this is an INSTALLED copy running on
              an address that can never receive an update — the one state the
              update system cannot fix by itself. */}
          <FrozenCopy />
          <OnlineStatus />
          <UiTheme />
        </LocaleProvider>
        <RoomTitle />
        <ServiceWorker />
      </body>
    </html>
  );
}
