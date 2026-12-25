# Appendix A. Every source file, and what it is for

Generated from the comment at the top of each file. Where a file has no such comment, that is said too: it is a gap worth filling.

## A.1 Pages and routes

#### `app/admin/page.tsx`

*No header comment.*

#### `app/api/app-icon/route.ts`

The real logo of a web app somebody put in their pocket.

WHY THE SERVER FETCHES IT AND NOT THE PHONE. Asked for plainly. The pocket drew a letter on a colour instead, and the note in lib/pocket.ts gave two reasons. Both are answered by moving the fetch rather than by accepting them:

1. THE CONTENT POLICY. `img-src` is `'self' data: blob:`. A tile pointing straight at https://faithlife.com/favicon.ico would need it widened to arbitrary origins, which weakens the policy for every page in the app, for ever, to draw an icon. An image served from THIS origin needs no change at all, so the policy stays exactly as narrow as it was.

2. THE PRIVACY. A favicon loaded by the browser is a request from a church member's phone to that company, carrying their IP address, every time the rail renders. Spotify and Facebook would learn that somebody is sitting in this app and roughly where they are. Fetched here, the only thing those companies see is a server asking for a picture, once, and nothing about any member at all.

#### `app/api/auth/sign-in/route.ts`

*No header comment.*

#### `app/api/keep-awake/route.ts`

The daily wake-up: one tiny read of the church's own database, so a project on Supabase's Free plan is never paused for being quiet.

WHY IT IS IN THE APP. Supabase pauses a Free-plan project after about a week without activity, and a paused project takes the whole app down. A church that meets on the Sabbath can easily go a quiet week. The GitHub job (.github/workflows/keep-awake.yml) needs secrets set by hand, and on a copy that never had them it never ran. This needs nothing: vercel.json asks Vercel to call it once a day (Vercel's free Hobby plan allows that), and the database address it reads is the one the app was built with. Any other host can call it from its own scheduler, or keep the GitHub job.

WHAT IT CAN DO: one read of one row, with the publishable key every browser already holds, against the database this deployment was built for and no other. It takes no input. It answers only whether the database answered; it never returns data, the address or the key.

#### `app/api/updates/picture/route.ts`

A story's picture, fetched by this app's server from the organisation's own site and handed to the phone as this app's own image.

WHY THROUGH THE SERVER. The content policy is `img-src 'self'`, so a phone draws only pictures from this app. Widening it to every church site would let any page of the app load from them; this keeps it shut and means a member's phone never tells another site it opened Home.

WHAT CAN BE ASKED FOR: an organisation and a story's number, never an address. The address is the one in that organisation's own feed, or the og:image on the story's own page, and either must be https on the organisation's own host (ownLink). Redirects are not followed, so a picture cannot be bounced somewhere else. Only JPEG, PNG, WebP, GIF and AVIF are passed on (never SVG, which can carry script), at most 4 MB, with `nosniff` and a policy of its own that runs nothing.

#### `app/api/updates/route.ts`

Church & Mission Updates: an organisation's own news, read by this app's server so a member's phone never talks to another site to draw Home.

Only the addresses in lib/updates/organisations.ts are ever fetched: the caller names an organisation, never an address (lib/updates/read.ts). A feed that refuses or is not a feed is "no stories", and Home offers the organisation's news page.

EVERY STORY GETS A PICTURE ADDRESS ON THIS APP, never the other site's: a phone loads /api/updates/picture, which fetches the organisation's own photo. So the content policy stays `img-src 'self'` and the member's phone tells no other site that it opened Home.

#### `app/api/updates/sample-photo/route.ts`

One of the sample church's real photographs (lib/updates/sample-photos.ts), fetched from the address written there and handed on as this app's own image. Asked for by name, never by address. Anything that goes wrong sends the browser to the drawing it replaces, so the tutorial never shows a broken picture, offline or on a private network.

#### `app/apps/page.tsx`

The Apps room, retired in favour of the pocket.

THE ROUTE STAYS, for the same reason the Guild Room's does: links already point here, and a not-found page reads as a broken app rather than a room that was replaced. Anything a Director added is still in `church_apps`; the table was not dropped.

#### `app/cases/page.tsx`

Admin Reports, in a room of its own.

Until 27 October 2026 this address was the court room. Asked for that day. So it is the list of reports and one conversation about each (components/LiveAdminReports.tsx), the same list Settings shows under Admin Reports, at an address that can be linked to and come back to.

EVERY ROLE HAS IT. A Guide or an Explorer who raised a report, or who has been brought into the conversation about one, reaches it here as much as a Director does; narrowing the route to leadership would turn their link into a refusal.

#### `app/church/page.tsx`

*No header comment.*

#### `app/dm/[id]/page.tsx`

*No header comment.*

#### `app/dm/page.tsx`

*No header comment.*

#### `app/ds/page.tsx`

*No header comment.*

#### `app/faq/page.tsx`

Questions people ask, for anybody: no sign-in needed.

Linked from the front door and both sign-in screens, so somebody holding an invitation can find out what they are joining before they join, and from the privacy notice. The same answers are in Settings, Help, for people already inside (components/Faq.tsx draws them; lib/faq.ts holds them).

A server component, so the page has a title of its own in a tab or a shared link; only the search box and the answers are drawn in the browser.

#### `app/forgot-password/page.tsx`

/forgot-password -- ask for a link to choose a new password.

Its own page, not a button on the sign-in page: reported on 26 October 2026, people were confused to find a password being reset from the place they sign in. The tutorial half of the app has no passwords, so a visitor there is sent back to sign-in, which lets them pick a sample person.

#### `app/global-error.tsx`

The last resort, shown only when the app could not start at all.

components/SelfHeal.tsx repairs this automatically the first time. If the person lands here, the automatic repair already ran once this session and the fresh copy failed too, so reloading on a timer would just spin. Instead they get a plain screen, an honest sentence, and a button that does the same repair on purpose.

This file deliberately imports nothing. A broken build is exactly the moment when reaching for a shared helper fails, and a recovery screen that cannot render is not a recovery screen. Inline styles for the same reason: the stylesheet may be one of the files that did not load.

#### `app/guilds/page.tsx`

The Guild Room, archived.

The Guild Room was taken out of the app and archived, not deleted.

THE ROUTE STAYS AND SAYS SO. Deleting it would turn every link that already points here -- a notification somebody has not opened, a message where a Director wrote "see the Guild Room", a bookmark on a phone -- into a not-found page, which reads as the app being broken rather than as a room being put away. A person who arrives here should be told what happened in a sentence, not left guessing.

NOTHING BEHIND IT WAS REMOVED. The guilds, the posts and the amens are all still in the database, `list_guild_activity` still redacts names exactly as it always has, and a reported post can still be taken down from safeguarding -- which matters, because a report about something said in this room has to outlive the room. Bringing it back is restoring the navigation entries named in components/LiveAppShell.tsx.

#### `app/join/page.tsx`

*No header comment.*

#### `app/layout.tsx`

*No header comment.*

#### `app/library/page.tsx`

*No header comment.*

#### `app/login/page.tsx`

*No header comment.*

#### `app/mail/page.tsx`

*No header comment.*

#### `app/manifest.ts`

*No header comment.*

#### `app/menu/page.tsx`

The Menu tab. Every room this person has, written out, and the way out.

Opened from the bottom bar on a phone or a pad (components/TabBar.tsx). It is a page rather than a panel over the page for the reason a messaging app makes it a tab: it IS a place you go, the phone's own Back leaves it, and the bar stays on screen with Menu lit so you can see where you are. It works at every width; a desktop simply has the rail and rarely needs it.

Both halves draw the same list from the same function, railGroupsFor(), so a room is in the Menu for exactly the people whose rail has it.

#### `app/music/page.tsx`

The Music room (4 October 2026), for every role on both halves of the app. The room itself is components/music/MusicRoom.tsx; this page only puts it in the right shell. Nothing in the room reads or writes the church's database, so the two halves draw exactly the same thing.

#### `app/new-password/page.tsx`

/new-password -- where the link in a password e-mail opens.

It redeems the link, asks for the new password (and, for an account with an authenticator app, its code), and says it is done. The invitation page forwards any reset link here, so an older e-mail still lands in the right place. The tutorial half of the app has no passwords, so a visitor there is sent back to sign-in.

#### `app/office/page.tsx`

The office: where the work is done, as opposed to where the people are.

WHY THIS ROOM EXISTS. The tools were scattered through the screens that are about people. A Guide's roster carried study-writing, library-stocking and a blog desk under the list of the five people they walk with; a Director's analytics and export lived inside one tab of the admin screen, three clicks from anywhere. So the screens about people were long, and the tools were hard to find, and both problems have the same fix.

The split is by KIND OF WORK, not by permission:

* a roster, a conversation, a case -> about a person, on their own screen * numbers, exports, stocking a shelf -> office work, in here * a blog post, an announcement -> Home's Blog and Announcements folders

#### `app/page.tsx`

*No header comment.*

#### `app/password/page.tsx`

/password -- one address for the one task.

REPORTED: (a bug report)

LIVE ONLY, AND THAT IS NOT AN OVERSIGHT. The tutorial half of the app has no accounts and no passwords -- its people are sample data in browser storage -- so there is nothing here for it to change. A demo visitor is sent to their own settings rather than shown a form that could not do anything.

#### `app/policy/page.tsx`

How we treat each other here.

WRITTEN TO BE READ, which is the whole difficulty. Every church has a safeguarding policy and almost nobody has read one: they are written by lawyers, for lawyers, to survive a complaint rather than to prevent one. A policy nobody finishes protects nobody.

So: short sentences, no clause numbers, no "the Organisation shall", and the part people actually need — how to report, and what happens next — near the top rather than buried at the end. The audience is a church member in their forties who is not technical and is possibly upset.

#### `app/privacy/page.tsx`

What we do with what you tell us.

WRITTEN TO BE READ, like the safeguarding policy beside it. Almost nobody finishes a privacy notice, which is why almost every one of them is written as though nobody will. This one is short sentences and no clause numbers, because the audience is a church member who has just been invited by somebody they trust and is deciding whether to sign up.

TWO THINGS EVERY CHURCH RUNNING THIS MUST FILL IN: who the controller is, and who the Data Protection Officer is. Since 28 October 2026 they are a setting the church's Director fills in (Settings, Church), read here by components/ChurchLegal.tsx, so no person's name is written into this public source. Until they are filled in the notice says so, visibly: a notice with a plausible-looking wrong name on it is worse than one that admits it is unfinished.

#### `app/privacy/young/page.tsx`

The privacy notice for members under 18.

WHY IT IS ITS OWN PAGE. The National Privacy Commission's Guidelines on Child-Oriented Transparency (No. 2024-03, 17 December 2024) ask for a notice a child can follow, written for the age of the children likely to read it, and say that one notice for adults and children is not enough. This app walks with young people whose parent or guardian has agreed, so they get their own page. Asked for on 19 November 2026.

WHO IT IS WRITTEN FOR: somebody about twelve to seventeen. Short sentences, everyday words, "you" and "we", and no section numbers. Every fact here is also in /privacy, which stays the full notice; if one of them changes, change both (tests/the-law-is-written-plainly.mjs checks that each promise here has its match there).

It is not legal advice.

#### `app/profile/page.tsx`

*No header comment.*

#### `app/publish/page.tsx`

/publish IS HOME'S BLOG FOLDER NOW.

Publish was a room of its own, for every role, from late September 2026. On 3 October the owner moved its two halves into Home.. Home (/church) has a Blog folder, with the writing desk above what people wrote, and an Announcements folder for those who pin notices.

The address stays, because it is in people's bookmarks, in installed apps' history and in older messages, and a link that leads nowhere is worse than one that leads somewhere slightly different. `?room=` opens the folder (components/Rooms.tsx).

#### `app/robots.ts`

*No header comment.*

#### `app/sabbath/page.tsx`

This Sabbath, for every member: the program the church shared, and a leader's own programs, readable and editable with no signal.

WHY THIS PAGE DOES NOT WAIT FOR THE DATABASE. Every other signed-in page asks the database who the person is before it draws anything, so opened with no signal it can only say it could not load the account. This one has nothing it needs from the database to be useful: the programs are on the phone. So when the person cannot be looked up, it draws from the device for the account this browser is signed in as, says so, and catches up the moment the church can be reached.

That fallback reads only this device's own storage, under this browser's own signed-in account. It unlocks nothing on the server, and the remembered role it uses decides only which of the device's own lists to show.

#### `app/safety/page.tsx`

How you are kept safe, on one page anybody can read in two minutes.

24 December 2026. The full notice (app/privacy) is long because the law asks it to be, and studies of notices find that few people read one to the end. This is what a member, a parent or a church board asks first. Each line is something the app does today and a check proves (docs/SECURITY-LAYERS.md); what it cannot do is said as plainly. Change a line only with the thing itself.

#### `app/settings/page.tsx`

*No header comment.*

#### `app/setup/page.tsx`

/setup — the page that tells you what is left to do, and checks.

WHY THIS EXISTS. Everything needed to run a real Hope Beacon already ships in this repository: the whole schema, the security rules, the sign-in gateway. What was missing was any way to find out WHERE YOU ARE. A developer who had done three of the four steps saw exactly what a developer who had done none of them saw — the sample-people front door — with nothing on screen to say which step was still outstanding or that a step existed at all.

So this page does not explain the project. It answers one question: what do I do next? It probes the real connection and names the next action, and it is reachable in both modes, because the mode you are in IS the thing you are trying to change.

It reads only. It writes nothing, stores nothing, and sends nothing anywhere except the one query below, to the database you configured yourself.

#### `app/signup/page.tsx`

*No header comment.*

#### `app/study/page.tsx`

The Study Room: a room in My Rooms, not a card at the bottom of a tab.

ASKED FOR, AND GOT WRONG THE FIRST TIME, and then, after it arrived as a card under the Study tab:

In this app a ROOM is a specific thing: an entry in the left rail beside Home, My Journey and My Files, with a page of its own. A card inside another room's tab is not that, and it also gave a full editor about a third of a screen to live in, which is the opposite of what an editor needs.

So: its own route, its own rail entry, and the editor gets the page. It opens on arrival rather than behind a button, because walking into the Study Room IS asking for it -- the button exists so nobody downloads three megabytes while reading something else, and that reason does not apply here.

#### `app/sw.js/route.ts`

*No header comment.*

#### `app/talk/page.tsx`

/talk — the conversation, full screen, with a way out.

A REAL ROUTE RATHER THAN ONLY A PANEL. The chat had to be somewhere you can go, and a route is what makes that true rather than decorative: the back button works, a reload keeps you in the same conversation, a notification can point at the thread instead of at the app in general, and the installed app can be opened straight into it. A panel that exists only in memory has none of that, and is the version people find themselves lost inside.

EXIT GOES BACK, not to a fixed page. Somebody who opened the chat from the library should land back in the library. `router.back()` when there is somewhere to go back to, and home when the chat is where they arrived.

#### `app/terms/page.tsx`

Terms of Use: what you and your church can expect of each other here.

ASKED FOR on 28 October 2026. The app had a privacy notice and a safeguarding policy, and no terms at all.

WRITTEN TO BE READ, like the two pages beside it: short sentences, no clause numbers, the parts people need (how to report, how to leave) near the top. The audience is somebody invited by a person they trust, deciding whether to join, and often a parent reading on a child's behalf.

OUR OWN WORDS, for a church in the Philippines, not adapted from any other service's terms. The church named is the one in the link or the reader's own (components/ChurchLegal.tsx), never a name written into this public source.

#### `app/together/page.tsx`

Ten minutes at home, for every role on both halves of the app. It reads and writes nothing of the church's, so the two halves draw the same thing.

#### `app/version.json/route.ts`

*No header comment.*

## A.2 Components

#### `components/AddToCalendar.tsx`

"Add to calendar" on an agreed appointment, the same in the live app and the sample church. The first time it asks where (components/CalendarChoice.tsx); after that, one press does what the person chose.

#### `components/AfterMeeting.tsx`

"Did you meet?", then "Same time next week?" (lib/after-meeting.ts), the same for a Guide and an Explorer, in the live app and the sample church.

#### `components/AgreementBox.tsx`

The box that agrees to the Terms of Use and the Privacy Notice.

ONE BOX, EVERY PLACE THAT ASKS: the invitation form on both halves of the app, and the agreement step a signed-in member meets when they have not agreed to the documents now in force (lib/legal.ts says why each rule below is there).

* BOTH DOCUMENTS ARE LINKS, opening in a new tab so the form keeps what was typed. A link inside a label does not tick the box when tapped. * UNTICKED UNTIL THE PERSON TICKS IT; the form's button waits for it. * THE VERSION AND DATE ARE SAID under the box, so what was agreed to can be pointed at later. * IT IS NOT THE PERMISSION TO KEEP SENSITIVE INFORMATION. That is its own box with its own words (components/live/ConsentWording.tsx), beside this one, as the Data Privacy Act asks.

#### `components/AgreementNotice.tsx`

The sample app's agreement step: the Terms of Use and Privacy Notice now in force, agreed to before the app opens (lib/legal.ts).

The live app asks the same question in components/live/ConsentStep.tsx. In the sample, everybody seeded has agreed already, and somebody who joins agrees on the join form; this meets a person whose saved sample predates the current documents, or anybody when a version is raised, so the walkthrough shows what members will see.

#### `components/AnchoredPanel.tsx`

A panel that hangs off a button and STAYS ON THE SCREEN.

THE BUG THIS EXISTS FOR, photographed on a phone held upright: the notification panel opened with its left half off the edge of the screen. The heading read "ons", the switch was labelled "ications", and a safeguarding report said "rding report needs your attention". Every word that mattered was past the edge of the glass.

The cause is that `absolute right-0 w-80` aligns the panel's right edge to the BUTTON's right edge and then draws 320px leftwards. That is fine on a wide screen. The bell is about two thirds of the way across a phone header, so on a 412px portrait screen the panel starts at roughly -50px. Nothing clamps it, because nothing in that rule knows how wide the screen is.

Turning the phone sideways made it look fixed. It was not fixed; there was simply room. That is why the report was (a bug report).

#### `components/AnsweredPrayer.tsx`

"God answered this", said by the person who asked, and by nobody else.

It is offered, never asked about: a card that asked "has God answered?" would put that question to somebody still waiting. Nobody is told by pressing it. Telling the person who prayed is a second press, which puts words in the message box for them to finish and send. The live app and the tutorial both draw this.

#### `components/AppSearch.tsx`

The search box in the header: find a room, a setting, a look or a help answer by any word in it (lib/app-search.ts). On a phone it is a magnifier that opens a box across the header; wider, the box is always there.

#### `components/AppShell.tsx`

*No header comment.*

#### `components/AutoUpdate.tsx`

*No header comment.*

#### `components/BackButton.tsx`

The Back button an installed app does not get for free.

The manifest asks for `minimal-ui`, which persuades desktop Chrome, Edge and Android Chrome to keep a slim Back and Reload above the page. Safari has never implemented it, so on an iPhone home-screen app there is no browser Back at all and never will be. Without something in the page itself, a person who taps into a seeker's room, a lesson or a settings screen has no way out except the bottom nav — which only reaches the top-level sections, not the screen they came from.

Why this reads window.history.length rather than counting renders:

The first version kept a depth counter in component state, incremented on every pathname change. It never appeared. The shell that hosts this header is applied per page rather than in a layout, so it UNMOUNTS AND REMOUNTS on every navigation and the counter went back to 1 each time. `history.length` belongs to the browser, so it survives that. The e2e suite tests/e2e/app-back.js is what found it; the build was perfectly happy.

#### `components/BeaconLoader.tsx`

*No header comment.*

#### `components/BeaconSoundSetting.tsx`

The switch for Beacon's notification sound (lib/alert-sound.ts), both halves.

#### `components/BeforeYouMeet.tsx`

The one line on an Explorer's page that opens "Before you meet" (lib/before-you-meet.ts). What is inside is fetched when it is opened, by each half of the app from its own store.

#### `components/BeforeYouMeetPanel.tsx`

Inside "Before you meet": Remember, Ask, Open together, Pray; and afterwards the two questions whose answers are next time's Remember and Ask. The same in the live app and the sample church.

#### `components/Blog.tsx`

The Guide's blog, and the Explorer's reading of it.

WHY THIS EXISTS AS WELL AS THE CHAT. A conversation is one-to-one and expects a reply; that is its strength and also its cost. Some things a Guide wants to say are said once, to everybody, and should sit somewhere an Explorer can read them at midnight without owing an answer by morning. Sermon notes, a thought for the week, what is happening on Sabbath.

TWO SWITCHES, DELIBERATELY. `visibility` decides whether a post exists for anyone but its author — a draft is private until it is ready. `audience` decides who receives it once published. One flag would have meant the only way to take a post off the front page is to delete it, and a Guide should be able to retire last month's note without destroying it.

THE COUNTER SHOWS A NUMBER AND NEVER A NAME. It counts people rather than opens, so re-reading does not inflate it, and the author is excluded from their own count. Who read what is recorded only so the number can mean "readers"; it is never displayed. An Explorer should be able to read quietly, for the same reason they are never shown their own journey stage and the prayer wall carries no names.

#### `components/BookPages.tsx`

A PDF as a book lying open: one page on a phone, two on a wide screen, and a page that is taken by its edge and turned over like paper (lib/page-turn.ts).

From 23 December 2026: beside the scroll, and never in place of it.

THE PAGE FOLLOWS THE FINGER. Turning starts where the page is touched, bends to where the finger goes, and finishes or falls back when it is let go. A button, an arrow key and a tap on the edge of the page do the same turn by themselves, so nobody has to be able to drag (docs/VISUAL-LANGUAGE.md).

STILL PAGES ARE ELEMENTS, A MOVING ONE IS A DRAWING. Each page is drawn once to a canvas of its own and kept while it is near; only during a turn does one canvas over the book draw the sheet from those pictures. Nothing is drawn while somebody is reading.

#### `components/BuildNotice.tsx`

*No header comment.*

#### `components/CalendarCard.tsx`

My calendar: a person's own appointments, at the top of the side panel, so it is one glance away on a computer and one tap away on a phone, on every page.

Asked for on 23 December 2026, as part of the side panel and not a room of its own. It took the place of the desk's three-line Coming up, which an Explorer never had. The month, then the day pressed or what is coming up, then where else appointments should go. The live app and the sample church hand it their rows (components/MyCalendar.tsx).

#### `components/CalendarChoice.tsx`

"Where should your appointments go?" This app always has them; a phone's own calendar and Google Calendar are ticks, so it can be either, both or neither.

#### `components/CallInstead.tsx`

"Call instead?": beside an appointment whose time has come, and after a silence. Voice, because it asks less of somebody than their face does; the chat's own menu still offers video.

IT IS DRAWN ONLY WHERE A CALL COULD GO THROUGH: calls on for the church, and for an Explorer who is under 18 (or has given no birthday, which counts the same) the second switch and a recorded guardian's consent. The database decides again when it is pressed (docs/VIDEO-CALLS.md).

#### `components/Celebration.tsx`

Draws lib/celebrate.ts's celebrations: a burst over the page for under three seconds, and a line of words. It never takes a tap (pointer-events: none), never covers a control for longer than the burst, and is gone afterwards. The pieces are plain elements with CSS animations in app/globals.css (.celebrate-*), so nothing heavy is loaded for a moment of joy.

#### `components/Chat.tsx`

The sample app's conversation: the sample store's rows, handed to the one chat both halves draw (components/talk/ChatView.tsx).

A ONE-TO-ONE COPY OF THE LIVE CHAT, by the owner's rule for the sample half. Until 1 October 2026 this file drew its own thread -- a name and a time under every bubble, a word "Send", no way to change or take back a message, no days -- and the two had drifted into different chats. Now it only turns the store's messages, attachments and reactions into what ChatView draws, and passes the writes back to the store. Replies, reactions, voice messages, editing and taking back all behave as they do live, under the same rules.

A THREAD IS A SEQUENCE OF EVENTS, NOT TWO LISTS. Messages and attachments go in together and ChatView orders them by time, so a file sits next to the message it belongs to rather than at the bottom.

#### `components/ChurchBillboard.tsx`

*No header comment.*

#### `components/ChurchLegal.tsx`

The church named in the Terms of Use and the Privacy Notice.

The Data Privacy Act expects a privacy notice to say who holds the information and who its Data Protection Officer is. Those are the church's, not this project's, and they are a person's name and address, so they are not written into the public source: the church's Director fills them in (Settings, Church), and this reads them.

WHERE FROM, in order: the sample church on the sample side; on the live side the signed-in person's own church, else the church named in the link (`?church=`, which the invitation form adds, so a person reads their church's details before they have an account). Nothing found, and the documents say plainly that the church has not filled them in.

#### `components/ChurchTools.tsx`

The Office's room for a church's own tools (docs/CHURCH-TOOLS.md). In this project there are none, so there is no such room and nobody sees anything.

#### `components/ChurchUpdates.tsx`

Church & Mission Updates on Home: what is new at the Adventist organisations a person follows, from each organisation's own news.

The stories come from this app's server (app/api/updates), never from the phone to another site, and are drawn as plain text. An organisation whose feed gives nothing is still offered, as a link to its news page. In the tutorial nothing is fetched: the stories are samples and say so.

#### `components/ConsentHost.tsx`

*No header comment.*

#### `components/ConsentNotice.tsx`

*No header comment.*

#### `components/DataManager.tsx`

*No header comment.*

#### `components/DemoAnalytics.tsx`

The tutorial's analytics, and the two views under it.

WHY THIS FILE EXISTS. All of this lived inside app/admin/page.tsx, which was fine while the Admin tab was the only place that showed it. The Office room shows the same screen, and a page file in the App Router may not export anything but the page, so the choice was to duplicate it or to move it. A second copy of an analytics screen is two screens that disagree the first time one of them is changed.

Nothing here is altered from what the Admin tab already rendered. It is the same code in a file both callers can import.

#### `components/DemoBeforeYouMeet.tsx`

"Before you meet", from the sample church's own store.

#### `components/DemoLastOnline.tsx`

"Typing" and "Last online" in the tutorial: sample answers about sample people, and the same switch. Nothing is asked of anybody and nothing is sent.

#### `components/DemoRibbon.tsx`

*No header comment.*

#### `components/DemoTalkDock.tsx`

The chat bubble in the sample app: the live bubble's twin.

WHY THE SAMPLE HAS ONE NOW. Until 30 September 2026 the sample app had no bubble: its conversations were cards on two pages, a Guide's Talk tab and an Explorer's home. The owner asked for the conversation to leave those pages for the bubble, and for the sample to stay a one-to-one copy of the live app ("Yes, keep it 1:1"), because the sample is what a church tries and what the tutorial teaches.

SO EVERYTHING YOU SEE IS SHARED. The bubble, the sheet, the header with Report in it, the list and the sliding between them are components/talk/Dock.tsx, which the live bubble draws too. What is here is only the data: the sample store's pairings and messages instead of the live database's, shaped into the same thread rows.

#### `components/DeskDrawer.tsx`

The desk (My office, or My room for an Explorer), as a drawer on a phone or a pad.

ASKED FOR ON 30 SEPTEMBER 2026, with a screenshot of a phone scrolled past the page into My office, On the desk, Pocket and Player:

Below 1280px the desk used to stack UNDER the page, so every page on a phone was the page and then a second page of desk that nobody had asked for. It is a drawer there now: a small tab on the right edge opens it, the arrows inside put it away, and a swipe in from the right edge does the same as the tab. It starts closed. From 1280px nothing changes: the desk is the column beside the page it has always been, and this component steps out of the way entirely (`display: contents`, globals.css `.desk-drawer`).

THE SWIPE IS A SHORTCUT, THE TAB IS THE WAY. Android's gesture navigation claims both edges of the screen for Back, so an edge swipe there may be taken by the phone before the app sees it. Nobody has to know the swipe exists.

#### `components/DesktopNav.tsx`

THE ROOMS, DOWN THE LEFT SIDE OF A COMPUTER SCREEN.

Asked for on 3 October 2026, with a screenshot of a Guide's home on a wide screen: . It began as a look of its own, Desktop, and the same day the owner made it Classic's. So it is drawn under every look, and shown from 1280px up, the width the desk already moves beside the page at; below that, `hidden`, a phone and a pad keep the bar along the bottom.

THE SAME ROOMS AS THE MENU, FROM THE SAME LIST. railGroupsFor() is what the Menu draws for each role on both halves; drawing it again here means a room added to the Menu arrives in the sidebar without anybody remembering to. What it replaces on a computer, the bar along the bottom, is hidden by app/desktop-layout.css, which also turns the header into the top bar.

THE BAR'S THREE BUTTONS ARE NOT REPEATED HERE, under any look. Menu, People and My Files are how a phone or a pad gets around; on a computer every room is already in this column, My Files and each role's people among them. The Beacon, Study and Focus looks put the three back at the top of it for a day, and the owner (4 October 2026). tests/the-classic-look-stays.mjs holds it.

#### `components/DiscoverRow.tsx`

Discover: a row of app cards on Home, on its own and never inside Church & Mission Updates (lib/discover.ts says where the apps come from and why no news is ever here). Each card opens its app, goes into the Pocket with one tap, or is skipped with × and stays skipped on this device.

#### `components/EpubReader.tsx`

Reading an EPUB inside the app, full screen, like a book.

A book kept on the device could only be downloaded. This opens it (lib/epub.ts reads the zip and makes each chapter safe), and shows one chapter at a time in a sandboxed frame: pages side by side (two on a wide screen) turned with a tap, a swipe, a key or a button, or one long scroll. Nothing in the book runs and nothing in it is fetched; see lib/epub.ts for the three layers that hold.

What is remembered, on this device only: the size, colour and style you chose, and where you stopped in each book.

#### `components/EvangelisticMeetings.tsx`

Evangelistic meetings: a series of nights, planned the church's own way.

Asked for on 2 October 2026.. lib/evangelistic-meeting.ts says what the four freedoms are and why a block can be the team's only.

THE SAME HOUSE RULES AS THE SABBATH PROGRAM (components/SabbathProgram.tsx), because the same people use both and the phone is the same width: * one night open at a time, so a week of meetings is not one long scroll; * typing and arranging are two modes, so the boxes keep a phone's width and the move and remove buttons appear only when asked for; * nothing here reads the database. Meetings live on the device, and sharing goes through the one function the page hands in.

FREEDOM WITHOUT A BLANK STARE. A blank page is offered, but so is a plan to change: a night for each day with the usual program, and the team and a to-do list for the series. Every name, column, block and night in it can be renamed, moved or taken out.

#### `components/Faq.tsx`

The questions people ask, drawn the same way wherever they are read: on the page anybody can open before signing in (/faq), and in Settings, Help, in the sample church and in a real one. The answers live in lib/faq.ts.

SIMPLE ON PURPOSE. A search box, the questions under their headings, and an answer that opens under the question tapped. Each question is a native <details>, so it opens with a tap, a click or the keyboard, a screen reader announces it as something that expands, and it works before any script has loaded. Nothing animates.

A LINK TO ONE ANSWER WORKS. /faq#faq-sign-out opens that answer and brings it into view, so a Director can send somebody straight to it.

#### `components/Feedback.tsx`

*No header comment.*

#### `components/FeedbackNudge.tsx`

*No header comment.*

#### `components/FeedbackNudgeHost.tsx`

*No header comment.*

#### `components/FeedbackReviewInbox.tsx`

The Feedback inbox: read it, write it up, hand it on, close it.

ASKED FOR on 28 October 2026: feedback that, that a person checks first, and that the person checking can "fix manually", "give ... to other developers", or hand to "AI tools to help develop for solutions". The owner chose Directors and the Executive Director as the people who check (they already had this inbox), all three ways out, and a status the sender can see.

ONE SCREEN FOR BOTH HALVES OF THE APP. The live inbox (components/LiveFeedbackInbox.tsx) reads the church's database; the sample one (components/SampleFeedbackInbox.tsx) reads feedback kept on this device. Both hand this the same items and the same two actions, so what somebody learns on the walkthrough is what they will use, and the walks can test it.

THE WRITE-UP IS WHAT LEAVES. The member's own words, name and contact stay on this screen. Everything handed on (the brief, the GitHub issue, the file for AI tools) is built by lib/feedback/hand-on.ts from the reviewer's write-up alone, and scrubbed of email addresses and phone numbers on the way.

#### `components/FileDrop.tsx`

Drag files in, or choose them. One box for every place a person adds a file.

Asked for on 25 September 2026.. On a computer that means dropping a file from the desktop onto the box; on a phone, where nothing can be dragged, the same box is a button that opens the phone's own picker. Both land in one callback, so a screen that accepts files has exactly one way in to reason about.

#### `components/Folders.tsx`

Folders for the Office's own documents: Sabbath programs and evangelistic meetings.

Asked for on 2 October 2026.. The owner chose folders: a program or a series is put in a folder by naming one, and the list shows each folder as a group that opens and shuts.

A FOLDER IS A NAME, NOT A THING THAT HAS TO EXIST FIRST. Typing a new name makes the folder; moving the last item out of it makes it go. Nothing to create, rename or empty, and nothing to get out of step.

#### `components/FollowUps.tsx`

*No header comment.*

#### `components/FreshMenu.tsx`

*No header comment.*

#### `components/FrozenCopy.tsx`

"One person is stuck on an old version and nobody can work out why."

THE CAUSE, and it is not the update system. Hosts give every preview — and often every individual deployment — its own hostname, and to a browser a different hostname is a different application: its own icon, its own service worker, its own storage. A copy installed from one of those addresses can NEVER receive a production update. No amount of checking helps: the origin it was installed from is frozen at the build that was there that day, and the app is dutifully staying up to date with a version of itself that will never move again.

lib/canonical.ts already knows this. Until now it was used for exactly one thing — deciding whether to OFFER an install — and was deliberately silent otherwise, because a banner across the front door of a preview reads to a casual visitor like a security warning about the site itself.

#### `components/Glyph.tsx`

The icons a person has to press, drawn rather than typed.

THE BUG, circled in a screenshot on an Android phone: the sign-out button in the header was an empty box. Not a wrong icon, not a missing image, a tofu box, which is what a font draws when it has no glyph for a character.

The character was `⏻`, U+23FB POWER SYMBOL. It lives in the Miscellaneous Technical block, and that is the whole problem: it LOOKS like an emoji and is not one. Emoji get a guaranteed fallback, because every phone ships a colour emoji font covering the whole emoji set. A symbol from Miscellaneous Technical gets no such promise: it is drawn only if the text font happens to include it. Apple's system font does. Android's Noto Sans does not.

So it rendered on the iPhone it was written on, on the Mac it was tested on, and on the reviewer's laptop, and it was a blank box for everybody on Android.

#### `components/HomeBoard.tsx`

The billboard on Home: the church's announcements and blog posts as pictures you can see straight away and swipe through.

ASKED FOR (7 October 2026).

WHAT IT REPLACED. Home opened on a masthead and a grid of small text cards for the notices, with the blog a folder away. Nothing on it was a picture, and a post somebody had taken the trouble to write was two taps from where anybody would see it.

A ROW EACH, SWIPED SIDEWAYS. Announcements in one, the blog in the next, the way a streaming app stacks its rows: both kinds are on the first screen, and a church with twelve posts does not push this Sabbath's notice twelve swipes out of sight, which one mixed row would. Each card is most of the screen's width, so the edge of the next one says there is more. A card is its picture first (a photo, a short clip, or a video link's player), then the words. Tap one and it opens whole, in a sheet over Home.

#### `components/HomeTogether.tsx`

The way into ten minutes at home (app/together), under the church's notices. It says the same thing every day and to everybody: no "you have not done today's", because nobody is counting.

#### `components/HomeWelcome.tsx`

The top of Home on both halves: a greeting by name, the church, and the places a person goes most, including the web apps in their own pocket. Reads no church data: each half hands it the name and the counts.

#### `components/InstallCard.tsx`

Installing the app, as something you can go and find.

WHY THE AUTOMATIC PROMPT IS NOT ENOUGH, and this is not belt-and-braces.

* Chrome fires `beforeinstallprompt` only once its own engagement heuristics are satisfied — a certain amount of time on the site, a certain number of visits. On a phone handed round at a demo, that is usually never. * Firefox does not fire it at all, on any platform. * Safari has never had it, on Mac or on iPhone. * And once anybody presses "Later", the prompt is quiet for days.

So the floating card is a nudge for the people who happen to qualify, and this is the answer for everybody else: a permanent entry in Settings that works on every device, and says exactly what to press on the one you are holding.

#### `components/InstallChip.tsx`

A quiet "Install" in the header, for as long as the app is not installed.

The floating card asks once and then goes away for two days; Settings has the full instructions but you have to know to look. This is the middle: always visible on a device that has not installed the app, never visible on one that has, and one tap from the real thing when the browser offers it.

It disappears the moment the app is installed, which is the point — a permanent Install button inside an installed app is how you can tell nobody tried it.

#### `components/InstallHomeButton.tsx`

Install, on the front door, where somebody who has not signed in can see it.

WHY IT MOVED HERE. It was a chip in the signed-in header, wedged between the notification bell and the avatar on a row that is already tight on a phone. Two things were wrong with that. The people who most need to install are the ones who have just opened the link their church sent and have not signed in yet, and they never saw it. And on an iPhone the control cannot install anything anyway: it can only explain, and a 32px chip is not where an explanation goes.

So: a real button at the bottom of the front door, and the full card in Settings for people already inside.

IT DRAWS NOTHING ONCE THE APP IS INSTALLED. An installed app showing an Install button is the app telling somebody it does not know what it is.

#### `components/InstallPrompt.tsx`

*No header comment.*

#### `components/InstallSteps.tsx`

How to install Hope Beacon, in whichever browser is actually in your hand.

THE ASK. The card had steps for four situations: Safari on iPhone, Safari on a Mac, Chrome on Android, and Chrome or Edge on a computer. Anybody in Samsung Internet, Opera, Brave, Firefox, Vivaldi or one of the smaller Chromium browsers was shown Chrome's menu, could not find it, and stopped. Samsung Internet alone is a large share of Android phones.

WHY THIS IS A LIST YOU PICK FROM RATHER THAN A DETECTION.

Sniffing the user agent gets the common browsers right and everything else wrong, silently. Two specific traps decided it:

* Brave does not put "Brave" in its user agent at all. It is detected, if at all, by a `navigator.brave` object. * Searching for "Hola" in a user agent matches `Le Hola`, which is a LeEco PHONE MODEL and not a browser. A church member on that handset would have been told they were in a browser they have never installed.

#### `components/InviteManager.tsx`

*No header comment.*

#### `components/JourneyPath.tsx`

*No header comment.*

#### `components/KeptForNoSignal.tsx`

*No header comment.*

#### `components/LanguagePick.tsx`

THE LANGUAGE, BEFORE ANYBODY HAS SIGNED IN.

Settings, General, Language has offered sixteen languages for a long time, and it is behind the sign-in. Somebody who reads Cebuano or Arabic first met the app as an English front door and an English sign-in form, which are the two screens they most need to understand. So the same choice sits on both, small, in the corner where a phone puts it. It writes the same setting as Settings does (lib/i18n.tsx), so the app keeps the language after sign-in.

#### `components/LastOnline.tsx`

The switch for "typing" and "Last online", and the one time it is asked. The live app and the tutorial both draw these; what a press does is theirs.

#### `components/LessonSeriesLibrary.tsx`

*No header comment.*

#### `components/Linked.tsx`

The renderer for lib/linkify.ts.

The rules about what may become a link live in lib/linkify.ts, which is plain TypeScript with no JSX so the tests can import and exercise them directly. This file is only the drawing.

#### `components/Listen.tsx`

Listen: a lesson read aloud by a voice already on this device (lib/listen.ts). One lesson speaks at a time, and leaving the page stops it.

#### `components/LiveAccountPages.tsx`

The live profile, settings and password pages.

#### `components/LiveActivityAnalysis.tsx`

Who is being walked with, and who is not.

ASKED FOR.

WHY THIS IS NOT THE ACTIVITY RECORD AGAIN. The record answers "what happened", newest first, and it is the right shape for a question about an event. It is the wrong shape for the question a Director actually carries, which is "is anybody being left". Forty rows of things that happened do not say that one Explorer has heard from nobody in three weeks: that person appears in the feed exactly zero times, which is the whole problem, and a list of events can only ever show what is there.

SO THE QUIET COLUMN IS THE POINT OF THE SCREEN. Everything else here is context for it. The rows arrive sorted with the unpaired first and then the quietest, because sorting by name puts the person nobody has noticed wherever the alphabet happens to put them, which is how they stay unnoticed.

#### `components/LiveAdminReports.tsx`

Admin Reports: every report, and one conversation about each.

ASKED FOR, 27 October 2026, when the court room closed. One shared conversation per report, in which everyone sees every message; and, asked when the person a report is about should join, "Admin brings them in": the Director holding the report reads it first, then brings them in with one button, and from then on they read all of it and can answer.

WHAT THIS FILE IS NOT ALLOWED TO DECIDE. Who is in a conversation, who writes in it, who may bring somebody in and which reports may never be opened to the person they are about are all decided by the database (20261027130000_a_report_is_one_conversation). This screen draws what the database already decided; a bug here can hide a button, never widen a rule.

FOR EVERYBODY FROM FIVE TO SEVENTY-FIVE. Each card says in words what it is, who is in the conversation, and what the one next step is. Nothing needs a gesture to find, and the step that cannot be taken back (bringing somebody in) says exactly what it does before it does it.

#### `components/LiveAnalytics.tsx`

The church's numbers, for a Director or an Executive Director on a Tuesday.

WHO THIS IS FOR. Somebody who uses a spreadsheet occasionally and has never opened a BI tool, who has ten minutes before a meeting and needs to be able to say what is happening. So: a headline they can read at a glance, two charts that answer two specific questions, the averages a spreadsheet would give them, and a file they can attach to an email.

THE TWO QUESTIONS, replacing a generic "everything week by week" chart that answered neither:

1. Who is using it — Guides and Explorers, active and inactive, over a day, a week and a month. 2. Who is arriving and who is leaving — new members by role at any grain from daily to yearly, and the suspensions, refusals and removals beside them.

#### `components/LiveAnnouncements.tsx`

What the church has pinned, on its own.

SPLIT OUT OF LiveBillboard, which is the second time that file has given a piece away and for the same reason both times (see LiveWriteNotice). The billboard is the church screen: a masthead with the church's name and its counts, and the notices underneath. A Guide opening their own dashboard does not want the masthead — they want the notices, and until now the only way to have them was to bring the whole church screen along.

WHERE IT IS NOW, which was the ask: Explorer after the Guide's name and before the conversation. Their screen is a relationship first; a notice from the church sits under the person and above the talking. Guide the first thing on the dashboard. Director the first thing under the room tabs. The tabs stay put: see the and ED note in AdminPage on why nothing is ever allowed above them.

#### `components/LiveAppShell.tsx`

*No header comment.*

#### `components/LiveBell.tsx`

The notification bell, live.

A notification belongs to exactly one person and the policy says so. There is no insert policy at all: notifications are written by notify_user(), which is SECURITY DEFINER and checks that both people are in the same church. A client able to write this table directly could make the app say anything to anybody.

#### `components/LiveBillboard.tsx`

The church home board, live.

The tutorial has had a masthead, a strip of things for a Director to action, a row of notices and a stream of what is happening. Live had a heading and two stat cards. This is the same board against the real database.

TWO THINGS ARE DELIBERATELY DIFFERENT FROM THE TUTORIAL.

The notices are real rows a Director writes, not three hard-coded strings. A demonstration can pretend; a church needs to change the time of a meeting.

There is no feed of journey milestones. In the tutorial that stream is anonymised invented data. Against a real congregation of forty, "a friend moved forward this week" is a sentence a handful of people can attach a name to, and the people it is about never agreed to be in it. The counts say the same thing without pointing at anybody.

#### `components/LiveBlog.tsx`

The blog, against a real database. The live twin of components/Blog.tsx.

The demo version keeps posts in the browser and can decide for itself who sees what. This one decides nothing: it asks for posts and shows what comes back, because row level security already returned only what this person is entitled to (migration 0006). A filter here would protect nobody — the browser can call PostgREST directly with the same public key.

The one thing that could not be a policy is the reader count, because it is an aggregate rather than a row. It comes from a SECURITY DEFINER function that returns a NUMBER and never the names behind it. The Guide learns that four people read the post and never which four, for the same reason an Explorer is never shown their own journey stage: somebody exploring faith should be able to read quietly without being watched doing it.

#### `components/LiveBulkInvite.tsx`

Inviting a roomful of people from a file, by name and by role.

WHAT CHANGED AND WHY. This used to take a pile of addresses and give every one of them the same role and no name. That is fine for a column copied out of a spreadsheet and wrong for the thing people actually keep, which is a list with three columns in it:

Maria Santos, maria@example.org, Explorer Joel Reyes, joel@example.org, Guide

The old reader split on commas BEFORE it split on lines, so that first row became three fragments, two of which were not addresses. A file that says exactly who everybody is produced one invitation and two warnings. So the reader now takes a LINE at a time and reads the fields inside it, which is what makes the greeting in the email say "Maria" instead of "maria".

#### `components/LiveChurchPages.tsx`

The last two screens that still fell through to the placeholder.

/church and /mail were written against the in-browser store, so on a live deployment both showed AppShell's grey "This live screen is being connected" card. That card was the single most-reported thing in this app, and every report was the same underlying fault: a page with no live version.

/mail needed more than a port. In the tutorial it is a SIMULATED mailbox — "what Beacon would send you" — which is a teaching device and means nothing on a real deployment, where mail goes to real inboxes. Its honest live counterpart is the outbox: who has been invited, who has not arrived, and the link to hand over when the email did not make it.

#### `components/LiveDesk.tsx`

What is on your desk: what is waiting for you.

THE OLD ONE WAS ALWAYS EMPTY. The rail's desk card took a list of numbers and the live shell passed `[]`, hard-coded, so every signed-in person has always been told "Nothing waiting. A good place to be." whatever was actually waiting. It looked like a considered empty state and was a panel nobody had ever wired up.

WHAT IS COMING UP IS ABOVE IT, in the calendar (components/CalendarCard.tsx).

WAITING FOR YOU is work. Every line is something somebody is waiting on, it links to the screen that resolves it, and it disappears when it is done.

EVERY LINE IS A LINK. A dashboard number you cannot press is a number that makes somebody go looking, and the looking is where things get dropped.

#### `components/LiveExecutive.tsx`

What a Director and an Executive Director see beyond the member list.

The live executive page had invitations, approvals and pairing and nothing else, which is a workspace for administering people rather than a view of a ministry. This adds the three things the sample-data version has and the live one did not: the numbers, the board report, and the library.

EVERY NUMBER HERE IS A COUNT, NEVER A CONTENT. A leader is shown how many conversations are happening and never a conversation, how many prayer requests exist and never who wrote one. That is the same line the rest of the product draws, and it is drawn in the DATABASE — prayer_wall() and church_meeting_summary() return aggregates, and messages are unreadable to a leader by policy. Nothing here is a screen politely declining to render something it could have.

#### `components/LiveExport.tsx`

Taking the church's own data out of the app.

WHY A CHURCH NEEDS THIS. The data belongs to the congregation, not to us, and a church that cannot get a list of its own members out of an app is depending on us being here next year. The roster is the file somebody actually asks for: names, where they are, who walks with them.

EXPORT ONLY. The tutorial's version can also RESTORE, because its whole database is a browser tab and overwriting it costs nothing. Against a real congregation, restore means deleting live rows and putting older ones back, with a button in a screen, and there is no version of that which is safe enough to sit next to Download. Restoring a real project is a database job, and the handbook covers it.

EVERY ROW HERE IS A ROW THE READER COULD ALREADY SEE. This builds the file from the same calls the screens use, so the export can never widen access: it is subject to exactly the policies the person is subject to.

#### `components/LiveFeedbackInbox.tsx`

What people have actually said, where somebody can read it.

THE BUG BEHIND THIS SCREEN: Nothing was stuck. `setFeedbackSink` was never called anywhere, so every message went to the default sink, which honestly saves to the sender's own browser -- and there was no feedback table for anything to be stuck in. The messages are on the phones that wrote them.

Sending it somewhere was half the fix. This is the other half: a place to read it. A table nobody opens is the same complaint one level down.

NOT AN EMAIL, and worth saying because email is what was expected. The built-in mailer allows about two messages an hour for the whole project, so feedback routed through it would be dropped on exactly the days worth hearing about. This arrives instantly and cannot be rate limited.

#### `components/LiveGuildActivity.tsx`

*No header comment.*

#### `components/LiveGuildRoom.tsx`

Two things a Guide could not do, both on the Office screen.

`LiveAskToWalkWith` is the Guide's side: who is waiting, and a way to say "I have room for them" without catching a Director in a corridor.

`LivePairingRequestsForDirector` is the other side of the same table.

`LiveGuildRoom` is the Guides' room. A ROOM, NOT PRIVATE MESSAGES, and that is a safeguarding decision rather than a shortcut: every private conversation in this app happens in exactly one place and is reportable, and Guide-to-Guide direct messages would be a second private channel with no oversight. A room read by every Guide and by leadership is accountable by construction.

#### `components/LiveGuilds.tsx`

Guilds: the Directors' room for grouping Guides and Explorers, and the numbers that say whether those groups are actually alive.

A pairing is one Guide and one Explorer. That is right for discipleship and useless for everything a church does in groups — a campus, a cohort, a Sabbath team. A guild is that grouping with a name a Director chooses, and the naming is the part that matters to the people in it.

WHAT THE BADGES MEAN, spelled out on the screen rather than left to colour. A leader who cannot say what "thriving" measures will eventually trust it when it is wrong. The rules live in guild_metrics() (migration 0029) so the word and the number can never drift apart:

thriving somebody wrote in the last 14 days, every Explorer has a Guide, nobody is suspended steady written to in the last 45 days, nobody suspended watch somebody is suspended, OR an Explorer here has no Guide stagnant nothing written in 45 days, or the guild is empty

#### `components/LiveLibrary.tsx`

The church library, against a real database. A resource is a link or a file kept in the church's own storage, never a file in one browser. The database decides who sees which rows; nothing here filters for access.

#### `components/LiveLibraryRecord.tsx`

*No header comment.*

#### `components/LiveMeetings.tsx`

Booking a time together, for the two people in a pairing.

THE GAP THIS CLOSES. The tutorial has had this card since the beginning and the live app never did. What live shipped instead was "Your reminders": a private checklist only the Guide could see. Those are different things. A reminder is a Guide talking to themselves. A meeting is two people agreeing on a time, and agreeing is the whole point of an app about walking with somebody.

The database was ready. Migration 0009 created `meetings` with a title, a time, online or in person, a place, notes and a status, and wrote policies that let BOTH people read, create, edit and cancel. Nothing about this needed designing; it needed building.

THE EXPLORER CAN PROPOSE, NOT ONLY ACCEPT. That is deliberate and it is what the policies already allowed. Somebody who can only ever be summoned is not walking alongside anyone.

#### `components/LiveMinistry.tsx`

The rest of the ministry, live: recommendations, a Guide's private tools, and lesson series. See migration 0011.

WHAT IS PRIVATE HERE, AND FROM WHOM. Notes and follow-ups belong to the Guide who wrote them and to nobody else — not the Explorer they are about, not the Director above them. A private note a leader can read is not a private note, so that is a policy (`author_id = auth.uid()`) rather than a screen that declines to render.

#### `components/LiveMyData.tsx`

*No header comment.*

#### `components/LivePrayer.tsx`

Prayer, against a real database. See migration 0007.

Three components because there are three genuinely different views, not three styles of one view:

LiveAskForPrayer the Explorer's own — raise one, withdraw one, and pray for what their Guide has asked of them LivePrayerForGuide what their Guide sees, WITH the name — and where the Guide asks the people they walk with to pray for them LivePrayerWall what the congregation sees, with NO name

PRAYER RUNS BOTH WAYS (migration 20260924100000). Whoever asked, the other side can say "I am praying for this" and the asker is told; only the asker can withdraw it or call it answered. A request is somebody's words arriving on somebody else's screen, so every one that arrives carries a Report link on the same card: the words are copied into the report and every Director is told, and the person reported is not.

#### `components/LiveProgressReport.tsx`

The progress report in a church's own app: the same screen as the sample church's (components/ProgressReport.tsx), given what the database lets this reader see.

A GUIDE asks for their pairings, the journey, their meetings, the lessons sent and their own follow-ups. LEADERSHIP asks for the pairings and the journey only: the rules give leadership every Explorer's stage and its history, and nothing inside a pairing, and this screen does not ask for what it would not be given. No policy changed for it.

It keeps up: a stage moved, a study confirmed or a lesson finished elsewhere changes the report while it is open.

#### `components/LiveSafeguarding.tsx`

Safeguarding on the live app: raising a report, and a Director acting on it.

The demo has had this since it was asked for. The live database had nothing, which meant a real church with real members had no route at all — the exact inversion of where it matters.

The rules live in the database (migration 0021), not here. A Director reads reports because a policy says so; an Explorer cannot, whatever this file does. That ordering is deliberate: a screen that forgot to filter would leak nothing, because the rows never arrive.

#### `components/LiveSecurityAudit.tsx`

*No header comment.*

#### `components/LiveStudies.tsx`

Lesson studies: Guides and leaders write series of studies with handouts and publish them; anybody in the church reads them. A draft is visible only to its author.

#### `components/LiveSuspendOrRemove.tsx`

Suspend or remove: what a Director does when something has to stop.

Until 27 October 2026 this was "the trial room", beside a court room that heard a case first. The court room closed that day ("no more trial online"); the conversation about a report is Admin Reports (components/LiveAdminReports.tsx), and this is what is left, unchanged: the two acts that change somebody's account.

TWO ACTS, KEPT SEPARATE ON PURPOSE:

SUSPEND The account is switched OFF (0026). They stay in the church and keep their history, and cannot sign in at all; live sessions are dropped so somebody already signed in is out at once. Reversible: lifting it switches it back on. This is both "we are looking into it" and , and most real situations are one of those, not expulsion. REMOVE They are gone.

#### `components/LiveWriteNotice.tsx`

Writing an announcement, on the Publish screen.

SPLIT OUT OF LiveBillboard, which is where it was written and the wrong place for it to live. The billboard is the church's home screen: a person opening it is reading what the church has said, and a composer sitting on top of that screen made a reader's page into a writer's page for the three roles who can write. Writing now has a room, and the billboard shows the notices.

The take-down controls stayed on the billboard, beside the notice they act on. Deleting something is about the thing in front of you; writing is a task you go somewhere to do.

#### `components/LookBeforePaint.tsx`

Puts this device's look on <html> before the first frame (lib/look-before-paint.ts says why). Rendered in <head> by app/layout.tsx, so it runs before <body> exists, and nothing is drawn before that.

#### `components/Mailbox.tsx`

*No header comment.*

#### `components/MediaPlayer.tsx`

*No header comment.*

#### `components/MeetingRecord.tsx`

The appointment record, the same for a Guide and an Explorer (lib/meeting-record.ts says what happened to each one).

FOLDED SHUT UNDER ITS COUNTS, because a diary is about what is next: the summary line ("Met 4 times · 2 called off · 1 declined") is the answer most people want, and the list opens when somebody asks.

"DID YOU MEET?" ON AN AGREED TIME THAT HAS PASSED. Either person can say it took place or did not, and it is recorded with their name. Until somebody says, it counts as met, as the app always has.

#### `components/Meetings.tsx`

*No header comment.*

#### `components/MenuList.tsx`

The Menu tab: every room this person has, written out, one tap each.

ONE LIST, THE SAME ONE AS THE DESKTOP RAIL. The rooms come from railGroupsFor() in RoomRails.tsx, which is what the left rail draws at 1280px and up. So a room added for one role appears in both places or in neither, and a phone can never again be missing a room a desktop has -- the defect tests/live-header-fits.mjs was first written to catch, when the Office was reachable on a Mac and nowhere else. The sample side and the live side both hand their groups to this component, so they cannot drift either.

SHAPED LIKE THE MENU PEOPLE ALREADY KNOW: who you are at the top, then the places you can go, then the way out at the bottom. The picture that asked for it was a messaging app's own Menu tab; the rows here are this app's rooms and nothing else. Emoji mark each room as they do on the rail (decoration, which Glyph.tsx allows); the chevron you press toward is drawn.

#### `components/MessageBox.tsx`

The box you write a message in.

WHAT WAS WRONG. It was an `<input>`. A single line, 4000 characters allowed into it, and no way to see more than about forty of them at once. Somebody writing a real message — the kind people actually send their Guide, several sentences about something difficult — could see only the fragment under the cursor, and the text scrolled sideways as they typed. It was reported as (a bug report), and the second half of that sentence is the diagnosis: there is no up or down in a one-line input. Nothing was broken, and nothing could have been scrolled.

WHAT IT IS NOW. A textarea that grows as you write, up to a cap, and scrolls inside itself after that. It starts exactly one line tall, so a short reply looks and feels the way it always did.

#### `components/MinorBadge.tsx`

*No header comment.*

#### `components/MissionPulse.tsx`

The Mission pulse at the top of the church's numbers. Five views over one set of records: what to act on, how journeys move, what goes with progress (correlations), the raw counts behind it all, and the app's own health. The arithmetic is lib/mission-pulse.ts and lib/mission-analysis.ts; this only draws it, the same for the tutorial's sample church and a live one.

MOVES, BUT ONLY TO SAY SOMETHING. Numbers count up when the period changes, bars grow, a view settles in when chosen. All of it is skipped for somebody who asked for less movement, and every number is plain text first.

#### `components/ModeSwitch.tsx`

Move between the live app and the offline tutorial.

THEY ARE TWO SEPARATE THINGS. Live keeps real people in a real database and is invitation-only. The tutorial invents its people in this browser, works on a plane, and cannot reach a database at all. Neither is a cut-down version of the other — the same screens and the same features, different data behind them — and this control exists so nobody has to take that on trust.

It used to only DESCRIBE the mode, because the mode was fixed at build time by whether Supabase keys were present. A visitor to a deployed church app could not reach the tutorial by any route, and the one link this panel offered pointed at a query parameter nothing read. lib/tutorial.tsx moved the choice to runtime, so this now actually moves you.

It can only ever move in the safe direction. Choosing the tutorial cannot touch a database; leaving it cannot conjure one that was never configured, which is why a deployment with no keys is told what it would take rather than given a button that looks like it worked.

#### `components/MyCalendar.tsx`

Whose appointments the side panel's calendar draws: the signed-in person's from their church, or the sample person's.

#### `components/MySeries.tsx`

*No header comment.*

#### `components/NavLineIcon.tsx`

A plain line icon for each room in the left menu, drawn here (no icon package). Shown by the Modern look only (app/themes/modern.css); every other look keeps the room's emoji. A room with no drawing here keeps its emoji in Modern too.

#### `components/NewBadge.tsx`

"New", for seven days.

WHY IT EXPIRES. A badge that never comes off stops being information and becomes decoration: after a month every second person is "new" and nobody reads it. Seven days is roughly a week of church life, which is the window where somebody actually is new to the people around them.

IT IS COMPUTED, NEVER STORED. A stored boolean is correct on the day it is written and silently wrong a week later, with nothing to tell anybody it has gone stale. This reads the date it already has, every time it draws, so it cannot drift.

WHICH DATE. signup_completed_at is when they chose a password and actually arrived, which is what "new" means to the people meeting them. created_at is when a Director typed their address, which can be weeks earlier and would make somebody who joined this morning look like an old hand. It falls back to created_at only when the first is missing.

#### `components/NotificationBell.tsx`

*No header comment.*

#### `components/OnlineStatus.tsx`

*No header comment.*

#### `components/PdfFind.tsx`

Finding your way in a PDF: a word, a chapter, a page you marked, or a page number. One sheet, one button to open it.

#### `components/PdfFound.tsx`

The word somebody looked for, marked on the picture of a page. The letters' places come from the PDF itself.

#### `components/PdfReader.tsx`

Reading a PDF inside the app, full screen.

A PDF kept on the device could only be downloaded, and on an Android phone a download is saved to a folder with nothing shown, so it looked as though the file would not open. This draws each page with pdf.js (lib/pdfjs.ts, loaded only now) as the reader scrolls to it, and lets a page go again once it is far away, so a long book does not fill an old phone's memory.

OR AS A BOOK (components/BookPages.tsx), with pages that turn over like paper.

OR AS WORDS (components/PdfWords.tsx): one page's writing, large, in a column. AND FIND (components/PdfFind.tsx): a word, a chapter, a bookmark, a page.

With a `bookId` it opens where it was left (lib/reading-place.ts).

#### `components/PdfWords.tsx`

One page of a PDF as words: large, in one column, in the look the person has chosen, so nobody has to push a picture of small print about.

A paragraph can be tapped. In the Study Room that is where studying starts: say what it means, or be asked about it later (docs/STUDY-RESEARCH.md: putting a thing in your own words is among the best supported ways to learn it, and marking it alone is among the worst).

#### `components/PlaceSearch.tsx`

Where to meet: type part of a name, see the places it could be, tap one.

ASKED FOR, 26 September 2026.

So the box does three things a plain text box did not:

1. It SUGGESTS as you type -- places you have met before first, then places from the map -- each with its street, barangay, city and province, so the right branch of a restaurant with five branches can be told apart. 2. Tapping one SECURES it: what is saved is that place's name and address plus a map link to its exact spot (lib/live/place-pin.ts), so the other person opens the place that was chosen, not a guess from the words. 3. It SHOWS what was chosen, with a way to check it on the map before anybody is asked to go there, and a way to change it.

#### `components/PlanShelf.tsx`

The Office's plans as a file manager: folders you open, and plans you move and share without opening them.

Asked for on 13 November 2026.

WHAT IT ADDS TO THE FOLDERS THAT WERE THERE (components/Folders.tsx). A folder was a heading in one long list, and the only way to move a plan was to open it and retype its folder's name. Here the folders are tiles you open, with a path back to All plans; every plan's row says who can see it (Only you, Guides, Explorers, Everyone) and carries Move to, a single menu. Sharing itself stays inside the plan, where its copy is checked before anyone sees it; the row only says how it stands, and opens it in one tap.

A folder is still a name on a plan (lib/folders.ts): New folder… asks for a name and moves the plan into it, and a folder with nothing left in it goes.

#### `components/PlanTime.tsx`

The way into planning an appointment, kept behind one button so the next one is what the card opens on. The live app and the tutorial both draw it.

#### `components/PlayerBar.tsx`

The player, in two sizes.

`PlayerStrip` is the right-rail version: what is playing, the transport and the volume. It is the one people see all day, so it is deliberately small.

`PlayerPanel` is the full version, in the Music room: components/music/ PlayerPanel.tsx, a file of its own so that the rail, which is on every page, does not carry it.

BOTH DRIVE THE SAME ELEMENT. See lib/player.tsx: it lives above both, in the root layout, so pressing play in the rail and then opening the library does not start a second copy, and leaving the library does not cut the sound off. A video's picture moves to whichever of them is showing it and its sound never stops.

WHAT A PLAYER HAS TO HAVE, and this had none of it: a progress bar you can drag, the time so far and the time left, previous and next, and a mute. A play button and a volume slider is a toy.

#### `components/Playlists.tsx`

Playlists, and a player that keeps going.

PORTED FROM OPEN MORBITAL, the founder's local-first music player, used under the copyright holder's MIT grant; see NOTICES.md and lib/playlists.ts. Morbital's shape is kept: a named, ordered list of track ids, with a queue that has shuffle and repeat over it.

WHAT THIS ADDS THAT MediaPlayer DOES NOT. MediaPlayer plays ONE item, chosen by tapping it, and stops at the end. That is right for a Guide opening a study video somebody shared. It is not a music player: there is no next track, so listening to eight songs means going back to the list eight times.

The browser is still doing the playing — one <audio>/<video> element with `controls`, exactly as MediaPlayer does. What is added is only the part the browser cannot know: which file comes after this one.

#### `components/Pocket.tsx`

The pocket, on the desk. See lib/pocket.ts for why the marks are drawn rather than fetched, and why this lives in the browser rather than a table.

#### `components/PostMedia.tsx`

Photos and a short clip on a post: choosing them, and showing them.

Shared by every writing box and every place a post is read, so a photo looks the same on Home's billboard, in the open post and in the Blog folder. A `src` may be an ordinary address or a file kept on this device (`device:<id>`, lib/post-media.ts); these components show either.

#### `components/ProfileStatus.tsx`

YOUR PROFILE, AND WHETHER THE APP IS CONNECTED, AS ONE ROUND BUTTON.

Asked for on 13 November 2026. So the header's name, initials and LIVE chip become one icon: green when the app can reach the church, red when it cannot. The dot is never the only signal: the button's name says it in words too, for a screen reader and on a long press.

#### `components/ProgressReport.tsx`

The progress report, in the Office's Reports subroom: how the Explorers are moving along the journey, for a month or a quarter, in the shape an Adventist teacher or Bible worker would recognise. lib/progress-report.ts says what is counted, from what, and why each reader sees what they see.

ONE SCREEN, TWO HALVES. ProgressReportView draws a report from whatever it is given; the sample church's wrapper is below, and a church's own app's is components/LiveProgressReport.tsx, which asks the database.

THE NOTES ARE THE READER'S OWN, kept on this device for each period, the way a Bible worker's monthly report has a space for "other activities and experiences". They go into the Word file and the text, and nowhere else.

#### `components/PulseAlerts.tsx`

The warning system and the automations under the Mission pulse. The rules and what each automation will do are lib/pulse-alerts.ts; this draws them and carries out the four actions a leader is allowed to take.

#### `components/Quest.tsx`

*No header comment.*

#### `components/QuestPicker.tsx`

*No header comment.*

#### `components/ReadingSettings.tsx`

LANGUAGE AND TEXT SIZE, IN ONE PLACE THAT BOTH SETTINGS PAGES DRAW.

REPORTED WITH A SCREENSHOT OF THE LIVE SETTINGS PAGE:

Every part of it was already built. lib/i18n.tsx has held the scale, the localStorage key, the effect that applies it to the root font size, and the words `textSize`, `small`, `normal`, `large` and `xlarge` translated into all sixteen languages, for as long as the file has existed. LocaleProvider is mounted in app/layout.tsx, so it was running on every page of the live app the whole time.

What was missing was the screen. app/settings/page.tsx -- the DEMO settings, the one inside the tutorial -- had a folder called "Language and size". components/LiveAccountPages.tsx, which is the settings page every real person actually opens, had five folders and none of them was that one. It did not even import useLocale. So the app could make its text bigger for anybody who was pretending, and not for anybody who was using it.

#### `components/ReportDialog.tsx`

Reporting somebody, in the moment you decide to.

The hard part of this is not the form. It is that a person about to use it is upset, unsure whether it "counts", and afraid of what happens next. Every choice here is aimed at that:

* WHAT HAPPENS IS STATED BEFORE THEY TYPE, not after they submit. The facts that decide whether somebody reports at all are who is told and when, so they are the first thing on screen: the other person is not told when it is sent, a Director reads it first and may then bring them into the conversation about it, and the person reporting is told if so (20261027130000_a_report_is_one_conversation; until 27 October 2026 the other person was never told at all, and reports made then stay that way). * THE DETAIL BOX IS OPTIONAL. Requiring an explanation asks the person to write down the thing they are upset about before they are ready, and some will close the dialog instead. * NO "ARE YOU SURE?". A confirmation step reads as the app doubting them. Reporting is reversible in the sense that matters — a Director can close it as nothing to answer — so there is nothing to guard against. * IT CANNOT BE FIRED BY A MIS-TAP. The control that opens it is a plain text link, not a button sitting next to Send.

#### `components/ResetLinkHandover.tsx`

Sends a password-reset link that landed on the wrong page to /new-password (lib/reset-link-handover.ts says why). Rendered in <head> by app/layout.tsx.

#### `components/Reveal.tsx`

A box under a button that grows open and shrinks closed, instead of appearing in one frame and pushing the page down with a jolt (3 November 2026). The movement itself is in lib/motion.ts (growIn, shrinkOut), behind the reduce-motion setting.

#### `components/Rich.tsx`

The renderer for lib/rich-text.ts.

The rules about what becomes bold, italic or a link live in lib/rich-text.ts and lib/linkify.ts, which are plain TypeScript with no JSX so the tests can import and exercise them directly. This file is only the drawing.

A DROP-IN FOR `<Linked>`, and the difference is the point. `<Linked>` is for text somebody typed into a message box: a chat line, a prayer request, a note under a ministry. Nobody writes `**` in those, and turning asterisks into formatting there would surprise the person who typed one.

This is for text somebody WROTE -- a study, meant to be read later by somebody else, with sections and emphasis. Fifteen of the sixteen studies on the shelf already carry that formatting and were showing it as asterisks.

#### `components/RoleSwitcher.tsx`

*No header comment.*

#### `components/RoomRails.tsx`

*No header comment.*

#### `components/RoomTitle.tsx`

The browser tab says which room is open. Every page used to be named only after the app, so tabs, history and a screen reader could not tell them apart. The room and never a person: a tab can be seen over somebody's shoulder.

#### `components/Rooms.tsx`

*No header comment.*

#### `components/SabbathProgram.tsx`

The Sabbath program: plan the order of service for a Sabbath, then take it away (a Word file, a picture, text for a group chat) or share it with the church inside the app.

Asked for on 2 October 2026 for Guides, and the same day: simple to use, with Advanced settings, shareable with Explorers, ready for Canva without cost or legal risk, and usable on every device with or without a signal. docs/SABBATH-PROGRAM-RESEARCH.md records the open-source tools this was modelled on and what was taken from each.

ONE COMPONENT, THREE PLACES. The Office's Sabbath program folder, and the This Sabbath page (app/sabbath/page.tsx), in a church's own app and in the sample church. Nothing here reads the database: programs live on the device (lib/sabbath-program.ts says why), and sharing goes through the one function the page hands in, which uses the rules posts already have.

#### `components/SampleFeedbackInbox.tsx`

The sample's Feedback inbox: the live inbox's screen, reading the feedback sent from this device (lib/feedback/on-this-device.ts), so the walkthrough shows a Director exactly what they will do with real feedback.

#### `components/SayHello.tsx`

A first sentence for a Guide, when nothing has passed between the two of them for a while (lib/turn-first.ts, silence). The same in the live app and the sample church.

THE HARD PART IS THE FIRST LINE. Three in four people who left had been through something hard that year, and one in four "just drifted away" (docs/STAYING-IN-TOUCH.md). So these ask how somebody is. None of them says "we have missed you" or "where have you been": nobody is told they were counted.

NOTHING IS SENT. A tap writes the words in the box of their conversation, for the Guide to change, and only the Guide presses Send.

#### `components/SeekerNotes.tsx`

*No header comment.*

#### `components/SelfHeal.tsx`

*No header comment.*

#### `components/SentryBeaconMark.tsx`

The app's mark.

An open ring that flicks inward into a speech tail: a conversation someone left open. That is the product in one shape — one person staying with another — and the circle deliberately does not close.

TO USE YOUR OWN LOGO: replace RING and TAIL below with your own SVG path data, or replace the whole <svg> with an <img>. Then run `node scripts/gen-icons.mjs` so the favicon and the home-screen icons are regenerated from the same drawing. Colours come from lib/brand.ts.

Drawn as geometry rather than shipped as an image, on purpose. A pasted PNG is the thing people notice: it brings its own background, its own idea of white, its own soft edges, and it blurs on a high-density screen. This is vector at every size and sits on navy or on white with no halo.

#### `components/ServiceWorker.tsx`

*No header comment.*

#### `components/ShareSheet.tsx`

*No header comment.*

#### `components/SourceCard.tsx`

Where this app's source code is — offered from inside the app, on purpose.

A courtesy, not an obligation: the MIT License does not require it. Most people who use this app never see the signed-out front page again after their first visit, so the link to the code lives here too.

IF YOU FORK THIS AND CHANGE ANYTHING, CHANGE SOURCE_URL in lib/brand.ts to point at your own repository, or your congregation is told "here is the code you are running" and shown somebody else's.

#### `components/StrayFileDrops.tsx`

A file dropped where nothing takes files is ignored, not opened.

A browser's own answer to a file let go over a page that did not ask for it is to OPEN THE FILE: the tab leaves the app and shows the PDF or the picture instead. Whatever was being typed goes with it. Found on 28 September 2026, when a study being edited took files only on a small box at its foot, and a handout dropped a few pixels away from that box took the Guide out of the app and their edit with it.

Every place that takes files marks the drop as handled (FileDrop, DropArea, the Resources card, the bulk-invite list), and this listens on the window, after all of them, so it only ever sees a drop nobody took. It then does the one thing the browser would not: nothing. While a file is dragged over such a place the pointer says "not here" rather than inviting a drop.

#### `components/StudyThis.tsx`

"Study this": a lesson opened on a page of the reader's own Study Room, with questions to answer under it (lib/lesson-to-study.ts). Pressing it again opens the same page, never a second one.

#### `components/SubroomMenu.tsx`

Every sub-room of a room, in one drop-down, on every device.

ASKED FOR ON 30 SEPTEMBER 2026.

The strip it replaces scrolled sideways inside its own box, so on a phone the rooms past the edge of the screen were simply not there for anybody who did not know to swipe. A list that opens shows every one of them at once.

WHAT THE OLD STRIP GOT RIGHT IS KEPT ON THE CLOSED BUTTON. Rooms.tsx used to explain why it was not a drop-down: a closed menu hides how many rooms there are, and whether something is waiting in one you are not in. So the button says both -- "2 of 4", and a red count when something that needs doing is in another room -- and the question of whether to open it answers itself.

#### `components/TabBar.tsx`

Menu | People | My Files, along the bottom of every phone and pad.

WHAT IT REPLACED. Below 1280px the only way around the app was a row of emoji along the top: Church, Office, Publish, Library, Cases, Mail, Settings, sliding sideways under a thumb, with a gradient to hint that more were hidden past the edge. It worked, and it asked somebody to recognise eight small pictures, remember which one was which, and know to push the row to find the rest. That is a lot to ask of a person opening a church app on an older phone.

Asked for instead, with a sketch. Three words, always on screen, always in the same place, reachable by the thumb that is already holding the phone. Every room that was in the top row is in Menu, as a list with its name written out.

WHERE EACH ONE GOES is decided in lib/tab-bar.ts, which has no React in it so it can be tested on its own: People is the role's own home opened on its people, My Files is /library, Menu is /menu.

#### `components/ThisSabbath.tsx`

This Sabbath: the program the church has shared, on every member's phone, with or without a signal.

Asked for on 2 October 2026: the Sabbath program, and it must be "accessible to all devices, offline and online". The owner chose to send it as a post in the app (see components/SabbathProgram.tsx, "Share in the app"), so it arrives under the rules every post already has: the sender's name on it, readable only inside the church.

THE PHONE FIRST, THEN THE CHURCH. What this page shows comes from the device's own copy before anything is asked of the network, and the copy is brought up to date whenever the church can be reached. Signal is weakest in a church hall on the Sabbath morning, which is exactly when this is opened.

A leader's own programs are here too, so the editor that lives in the Office can also be opened with no signal at all.

#### `components/TrendChart.tsx`

*No header comment.*

#### `components/TrustedTypesPolicy.tsx`

The page's Trusted Types policy, first in <head> (lib/trusted-types.ts).

#### `components/TutorialBar.tsx`

The permanent "you are in the tutorial" bar, and the way out of it.

TWO SEPARATE FAILURES MADE THIS NECESSARY, both found by the owner opening the app rather than by any check:

1. THERE WAS NO WAY BACK. Pressing "Open the tutorial" took you to the tutorial's front door, which has no app shell around it — the mode switch lives in the header you only get AFTER choosing somebody to be. So the front door of the tutorial was a room with no exit, and the only way back to the real sign-up was editing the address bar.

2. IT LOOKED IDENTICAL TO THE LIVE APP. Same navy, same mark, same title, same gold button. Somebody who pressed the button and landed here concluded nothing had happened.

A timed notice was already in the layout (DemoRibbon) and could not fix either: it appears on a schedule, it can be missed, and it deliberately hides while the guided walk is running — which is exactly when somebody is most deeply inside sample data. What was missing is something that is simply always there.

#### `components/TutorialExtras.tsx`

The four things that only belong to the offline tutorial.

These used to be gated on IS_DEMO in app/layout.tsx, which is a server component and so can only read a build-time constant. On a church's deployed app that constant is permanently false, so the guided walk — the entire point of having a tutorial — could never appear there no matter what the visitor chose. Wrapping them in a client component is what lets the decision be made per visitor instead of per build.

The ribbon is the one that must not slip. A screen full of invented people with nothing saying so is how somebody types a real prayer request into sample data.

#### `components/TutorialHost.tsx`

*No header comment.*

#### `components/UiTheme.tsx`

Puts the look chosen on this device onto the page, once it has loaded.

The server always sends <html data-ui-theme="classic">, so Classic is there from the first paint and nothing moves for anybody who has not chosen otherwise. A look added later is applied here, after the first paint; if one ever needs to be there before it, that is a small script in the head, and the Content-Security-Policy in next.config.mjs has to allow it. See lib/ui-themes.ts.

#### `components/UsedBefore.tsx`

Rooms and places these two have used before (lib/used-before.ts), as a history: folded until asked for, and theirs to keep or delete from.

#### `components/VersionWatch.tsx`

*No header comment.*

#### `components/WhatsNew.tsx`

*No header comment.*

#### `components/WhichApp.tsx`

*No header comment.*

#### `components/WritePost.tsx`

*No header comment.*

#### `components/WritingMode.tsx`

Simple or Advanced: how much of the study-writing form somebody is shown.

ASKED FOR on 28 September 2026.

SIMPLE IS WHERE EVERYBODY STARTS, and it is the whole job: a name, the studies, their handouts and drawings, and Save. ADVANCED adds what a Guide who wants it can use -- a topic to group the series on the shelf, a line under its name, and the marks that make text bold or slanted, which are typed as asterisks and look like mistakes to anybody who has not been told.

ONE SETTING FOR THE WHOLE DEVICE, not one per form. Somebody who chose Advanced chose it for themselves, and being put back to Simple on the next study would be the app forgetting what they said. It lives in this browser only: it is a preference about the screen, not something the church needs to know. It never hides anything already written -- a topic typed in Advanced is still saved after switching back.

#### `components/draw/Draw.tsx`

The light half of the drawing board: the button, the picture, and the door the heavy half comes in through.

Everything a study screen needs to OFFER a drawing lives here and weighs nothing. The board itself (components/draw/DrawingBoard.tsx, with Excalidraw in it) is fetched by next/dynamic the moment somebody presses Draw a picture, so a Guide reading a study, or an Explorer, never downloads it.

#### `components/draw/DrawingBoard.tsx`

The drawing board: Excalidraw, full screen, for a picture that goes with a study.

ASKED FOR on 28 September 2026.

WHAT IT MAKES. A picture, saved as one PNG the study keeps like any handout: an Explorer taps it and sees it, on any phone. The drawing itself travels inside that PNG (Excalidraw's "embed scene"), so the person who drew it can press Change drawing and carry on with the same boxes and arrows rather than scribbling over a flat image. See lib/drawing-file.ts.

THE ONE RULE OF THIS FILE: nothing else imports it except through next/dynamic. Excalidraw is about a megabyte of script. It arrives when somebody presses Draw, and never on a screen where nobody is drawing -- tests/a-study-can-have-a-drawing.mjs holds that.

WHAT IS SWITCHED OFF, AND WHY EACH: - Pictures inside the drawing (the image tool, pasting or dropping a photo). A photo from a phone can say where it was taken, and a photo inside a drawing never passes through the step that takes that out. A photo is added as a handout instead, where it does. - Web embeds. The app's Content-Security-Policy refuses almost every frame, so an embed would draw as a broken box. - Open, Save to disk, Export and the theme switch. The only way out of this board is Save or Cancel, and the picture goes on the study. - The online library and the AI tools, which talk to Excalidraw's servers. - Its welcome text, which says drawings are "saved in your browser". Here they are not, so it says what is true instead.

#### `components/draw/excalidraw-asset-path.ts`

Where the drawing board's fonts are, and nowhere else. Imported FIRST by DrawingBoard.tsx, before Excalidraw itself, and that order is the point.

Excalidraw works out every font's address from window.EXCALIDRAW_ASSET_PATH and falls back to esm.sh when that is unset. scripts/excalidraw-assets.mjs copies the fonts into public/excalidraw/, so the path is set to them here.

AND THE FALLBACK IS TAKEN OFF. Even with the path set, Excalidraw adds esm.sh as a second source on every font. The Content-Security-Policy refuses it, so nothing is fetched from there -- but a browser checks every source a font names the moment the font is made, and each check is a "Refused to load the font" in the console: about 230 of them every time the board opened (found on 28 September 2026 by tests/e2e/a-study-can-have-a-drawing.js, which listens for any request that leaves the app). So a font made while the board is loaded has its esm.sh sources removed before the browser sees them, as long as a source of our own is left. Nothing else about any font changes.

#### `components/home-worship/HomeWorship.tsx`

Ten minutes at home (lib/home-worship.ts): sing, read, talk, pray. One phone in the middle of the table, so the words are large and one thing is on it at a time.

IT TAKES THE WHOLE SCREEN, because the phone is passed round: a child holding it must not see that a message has come, or open somebody's files by accident.

#### `components/home-worship/Hymn.tsx`

One verse of a hymn to begin with, and its tune for a home that does not know it. The words, tune and setting are all in the public domain (lib/music/hymns.ts). Fetched only when somebody begins.

#### `components/live/AdminPage.tsx`

*No header comment.*

#### `components/live/CallHost.tsx`

Runs a real call: the ring, the camera, the connection and the call screen. Mounted once above the routes (components/live/LiveCalls.tsx), so a call survives moving between pages, and there is never a second camera open. The database decides who may call whom; its own sentence is what a refused person reads.

#### `components/live/CallSettings.tsx`

The church's switch for calls, and the Guide's way to ask for one. The database refuses every call the switch does not allow; this card only says yes.

#### `components/live/ChurchSpace.tsx`

How full the church is, for its leaders, in Settings → Church. The words live in lib/space.ts; the numbers in public.church_space().

#### `components/live/ConsentStep.tsx`

ASKED OF EVERYBODY, NOT ONLY OF THOSE WHO SIGNED UP (13 October 2026).

Consent was asked for on the sign-up page and nowhere else, and a member who signed in with the password from their invitation never saw that page. On the live church that left 42 of 43 accounts with no consent on record, for information the Act counts as sensitive. This step stands in front of the whole signed-in app for anybody without a record (components/LiveAppShell.tsx) and asks in the same words as the sign-up (components/live/ConsentWording.tsx), after the same account of who looks after the app (lib/oversight.ts).

THE BOX STARTS UNTICKED and the button waits for it: a box that arrives ticked is not consent (NPC Circular 2023-04). Saying no is a real choice with a real button, and it signs the person out without recording anything more.

AND THE TERMS OF USE AND PRIVACY NOTICE (28 October 2026, lib/legal.ts). Everybody agrees to the versions now in force, in their own box beside the permission; somebody who agreed to an earlier version is told what changed and asked again, and is not asked for the permission a second time.

#### `components/live/ConsentWording.tsx`

*No header comment.*

#### `components/live/DoorPages.tsx`

*No header comment.*

#### `components/live/ExplorerPage.tsx`

*No header comment.*

#### `components/live/Face.tsx`

Faces on the live app: the photo a person chose, wherever somebody who may see it sees their name.

Asked for on 30 September 2026. Every list a Guide or a Director reads drew initials, even for somebody who had uploaded a photo. The storage rule already allowed it (anybody signed in may read a face; nobody but its owner may write one), so nothing about who can see what has changed -- only that it is now shown.

#### `components/live/GuidePages.tsx`

*No header comment.*

#### `components/live/HubGiving.tsx`

Keeping the hub running: the card every member sees on Home, and the Settings folder where Directors set giving up and treasurers record gifts. What each person may see and do is the database's decision (lib/live/giving.ts); these screens only ask.

OPTIONAL. Nothing here is drawn until the project switches giving on (HUB_GIVING = 'on', 20261026200000_giving_is_a_choice): givingCard() answers null, and every component below starts from it.

#### `components/live/JourneyBar.tsx`

The Explorer's own journey, drawn as movement rather than as a category.

THE ASK.

NO LABEL, NO NUMBER, NO TICKS, and each of those is a decision rather than an omission.

NO NAME, because tests/e2e/seeker-no-stage.js walks every screen an Explorer can reach and fails if any of the six stage words appears. That rule predates this bar and is untouched by it.

NO "3 of 6", because the screen this sits on says "Your journey is a relationship, not a score" a few lines further up. A fraction is a score. It would also hand somebody the exact thing the missing label withholds.

#### `components/live/LastOnlineSetting.tsx`

The switch for "typing" and "Last online" in a live church's Settings.

#### `components/live/LiveBeforeYouMeet.tsx`

"Before you meet", from the live database. Everything here is something this Guide may already read; nothing is asked for that another screen of theirs does not ask for.

#### `components/live/LiveCalls.tsx`

Where calls live: above the routes, beside the music player, so a call survives moving between pages. The host is fetched only for a signed-in member whose church has calls on; nobody else downloads it or opens a realtime channel for it. Once loaded it stays for the session, so a call is never cut off by a settings check; switching calls off stops new ones at the database at once.

#### `components/live/MemberProfile.tsx`

What a Director sees when they open somebody.

THE TWO QUESTIONS THIS ANSWERS, both asked by the person running a church, and. Neither could be answered from the roster, which showed a name, a role and a stage — everything the app knows about somebody was collected on sign-up and then only ever shown back to them.

IT IS A READ, NOT A FILE. No notes, no assessment, nothing a Director writes here. The moment a screen like this becomes somewhere to record an opinion about a member, it is a personnel file that the member cannot see and did not agree to. The one place a judgement is written down is the safeguarding record, where it is deliberately permanent and deliberately reviewable.

AND IT SHOWS ONLY WHAT THEY CHOSE TO GIVE. Every field below is optional on the sign-up form; a blank is a person who declined, and it is drawn as "not given" rather than left as an empty row, because a Director should be able to tell "did not answer" from "the screen is broken".

#### `components/live/NextStudy.tsx`

One sentence telling an Explorer what to do today.

WHY THIS EXISTS. Twenty-one studies are published in this church and two have been read. Nothing was broken in the library: the pairings are made, nobody is unpaired, materials are shared. What was missing is this card. My Journey opened on four folders and not one of them opened with a next step, so the studies sat behind a folder called Study and waited to be gone looking for.

BY NAME, NOT BY COUNT. "You have 13 studies left" is a chore. "A king who could not sleep" is a thing somebody might want to read. The title is the whole point of the card, so it is the largest thing on it.

AND A NUMBER THE EXPLORER MOVES THEMSELVES. The journey bar above this shows what the GUIDE has decided about somebody, and it does not move when they read. This one does, and the two sit together on purpose: what somebody else thinks of your progress, and what you actually did.

#### `components/live/PasswordPages.tsx`

The two pages for a forgotten password, each with one job:

/forgot-password type your address and we e-mail you a link /new-password the link opens here; choose a new password

The sign-in page only links to the first. Reported on 26 October 2026. The rules and the calls are in lib/live/password.ts.

#### `components/live/ReadingProgress.tsx`

How far through the studies somebody has got.

THE ASK.

ONE COMPONENT, THREE SCREENS. The Explorer sees their own bar above their studies, a Guide sees it on the person they walk with, and a Director or Executive Director sees it on the member's card. Three copies of a percentage calculation is two chances for the Director's number to disagree with the Explorer's, and a leader and a member looking at different figures for the same thing is worse than having no figure at all.

THE NUMBER IS NOT DECORATION. `BeaconLoader` carries a rule in its header that a bar must never invent a percentage, and this one obeys it: the numerator is rows in `lesson_reads` and the denominator is lessons that exist. When there is nothing to read the bar does not draw at all, because zero out of zero is not nought per cent, it is a question with no answer.

#### `components/live/TalkDock.tsx`

The chat bubble on every screen. Tapping it opens the conversation: full screen on a phone or pad, a side panel on a computer. The badge counts unread messages.

#### `components/live/TalkSurface.tsx`

Talk: the conversation as a place you go, not a card you scroll past.

WHAT THIS IS FOR.

Reported: (a bug report)

Before this, an Explorer's conversation was a card on a page with a journey bar above it and a library below, and a Guide's was one tab of five inside one Explorer's page — so a Guide with five Explorers had five places to look and no way to see who was waiting.

WHAT IT DELIBERATELY IS NOT. This is not a rebuild of anybody's messenger. The shapes a chat needs — a list that puts the waiting ones first, a thread, a count on the way in — are older than any of those products, and everything here is built out of this app's own pieces: the same `Conversation` the two pages already used, the same pairing rules, the same report control that must travel with a conversation wherever it goes. "Typing" and "Last online" are between the two people, and either may hide them. There are no receipts beyond the one this app already had, and no channel that is not a pairing two people are already in.

#### `components/live/TwoStep.tsx`

Two-step sign-in, on screen: the code at sign-in, and setting it up in Settings.

The work is in lib/live/two-step.ts and the lock is in the database (20261013140000_a_second_step_once_set_up_is_required). These are the three places a person meets it:

* CodeEntry: six digits, the one box both other places use. * TwoStepGate: stands in front of the whole signed-in app while the code is owed (components/LiveAppShell.tsx), the way the consent step does. * TwoStepCard: Settings, Password. Set it up, see that it is on, turn it off.

WORDS A PERSON ALREADY KNOWS. "Authenticator app" is what the app stores call these apps, and "code" is what the apps themselves show. Nothing here says TOTP, factor or assurance level.

#### `components/live/shared.tsx`

*No header comment.*

#### `components/music/Advanced.tsx`

The Music room's Advanced settings: one tick box per folder.

Asked for on 5 October 2026. The same answer the Sabbath program and the blog already give: every folder is exactly as simple as it was, and a tick box at the end opens the rest. It is off until somebody ticks it, remembered on this phone only, and turning it off puts that folder back as it was.

#### `components/music/Band.tsx`

The Band, at the top of Play: tap a player and they join in; ring the bells, and the tune you ring comes round again until you rub it out. Nothing here can sound wrong (lib/music/band.ts), and nothing is scored.

The band and its bells share the Play folder's one audio clock.

#### `components/music/Candles.tsx`

The candles either side of the piece's name. Playing well lights them, and in a piece with several voices each flame brings another voice in to sing with you. None is ever blown out.

#### `components/music/ConductorAdvanced.tsx`

The Conductor's Advanced settings: clicks between beats, how each beat sounds, a count-in, a speed trainer, and tempos kept for the hymns a choir sings often. Every one leaves the metronome as it was until it is changed, and turning Advanced off puts them all back.

#### `components/music/ConductorPanel.tsx`

The Conductor folder: a metronome that beats the way a conductor does.

The clicks come from lib/music/metronome.ts, on the audio clock. The baton is drawn from the same clock every frame: a dot that falls into each beat of the pattern (2, 3, 4 or 6) and springs out of it, along the curves a real hand makes, or along straight lines if those are chosen, so the choir can watch the beat as well as hear it. It can also run silent, the baton alone, for a conductor following it during a service.

The dot is moved by setting its position directly each frame rather than through React state, so the page does not re-render sixty times a second; only the beat number does, once a beat.

#### `components/music/Games.tsx`

Two short games for the ear and the eye, on the whole screen:

Read the note a note on the staff; press its key. Ten, then a score. Echo the tune hear a few notes, play them back; one longer each time.

No clock and no lives (lib/music/games.ts): a wrong key shows the right one and the game goes on, because the point is to know it next time.

#### `components/music/LearnPanel.tsx`

The Learn folder: a shelf of music books. Five teach, one thing to a lesson, the sixth is the hymnal, and a ribbon marks where you have got to. Opening a book shows its contents page. Below the shelf are two games. Asked for on 22 December 2026: fun and educational, and like music as it has always been learnt, from a book on a stand.

Everything is in the app itself, so it works with no signal, and how it has gone stays on this phone (lib/music/practice-store.ts). Nothing is locked: a person who already reads music goes straight to the hymns.

#### `components/music/Listen.tsx`

Listen: the media player, its playlists and the calming sounds, moved here from My Files on 4 October 2026, when the audio tools left the library.

THE FILES THEMSELVES DID NOT MOVE. Music somebody saved is still in their device library (lib/localMedia.ts), so My Files still lists it and still plays any one file with its own Play button; this room is where it is played as music, in order, with the full player. Music added here is saved to the same place, so it shows up in both.

#### `components/music/Metronome.tsx`

The metronome that stands by the music. It is the speed control: slide the weight on its rod, as on a clockwork one, up for slower and down for faster. It swings in time while the music plays. The arrow keys, − and + do the same.

#### `components/music/MusicRoom.tsx`

The Music room: for everybody who sings, plays, or only listens.

Asked for on 4 October 2026. Six folders, one per job:

Listen the media player, playlists and calming sounds, moved here from My Files (which keeps a Play button on each file) Tuner which note you are singing or playing, and how far off Conductor a metronome that beats the pattern a conductor's hand draws Pieces a photo of a page made clean, and a score file played part by part so a singer can learn theirs Play a keyboard; with Advanced, chords in any key and a beat maker (asked for on 5 October 2026.) Learn lessons, hymns and games at the piano, on the sheet itself (asked for on 22 December 2026)

EVERYTHING HAPPENS ON THE PHONE. Nothing in this room talks to the church's database or to anybody else: the microphone is measured and thrown away, a photo is straightened on the phone, a score is read on the phone, and what is kept is kept on the phone. tests/the-music-room.mjs holds that line.

#### `components/music/MusicStage.tsx`

The way into each part of the Music room: six bright tiles, each with a thing that moves as the real one does while it is in use: the record turns, the fork rings, the baton beats. Asked for on 22 December 2026, in place of a list of folders: something alive, that nobody has to read.

It is still six buttons with their names under them, in the order and with the ids every link into the room uses (?room=tuner).

#### `components/music/PageScanner.tsx`

Photo to clean page: choose a photo of a page of music, put a dot on each corner of the paper, and get the page back flat, cropped and black on white. The arithmetic is lib/music/page-scan.ts; this is the screen around it.

THE PHOTO NEVER LEAVES THE PHONE AND IS NOT KEPT. It is read into memory, shrunk, and dropped once the clean page is made. Only the clean page is saved, and it is drawn fresh from pixels, so nothing the camera wrote into the photo (where it was taken, which phone) comes with it.

THE PHOTO PICKER, NOT THE CAMERA. A plain image input lets somebody take a picture or pick one they already have, and the browser asks nothing. Using the camera directly would need a camera permission this app does not ask for anywhere (next.config.mjs: camera=()).

#### `components/music/PieceExplained.tsx`

"About this piece": what the score says about itself, in plain words, above the notes. Asked for on 6 October 2026, so that. The words come from lib/music/explain.ts, read from the score's own markings on the phone; nothing here is sent anywhere, and nothing is shown as HTML.

#### `components/music/PiecesPanel.tsx`

The Pieces folder: the choir's music, kept on this phone. Two kinds:

a clean page, made from a photo by the scanner (components/music/PageScanner) a score, opened to see and hear every part (ScoreView): a MusicXML file, or a PDF: from a notation program, read exactly (lib/music/pdf-read.ts), or a scan, read from its picture (lib/music/picture-read.ts)

Kept in the room's own store (lib/music/pieces.ts), apart from My Files. A saved score is checked again every time it is opened, exactly as when it was first chosen: what is on the phone is trusted no more than a new file. A PDF is kept as itself and read again each time; a scan, which takes seconds a page, is read once and what was seen is kept beside it.

#### `components/music/PlayPanel.tsx`

The Play folder: somewhere to make music, not only learn it.

Asked for on 5 October 2026.. Simple is a band to play with (components/music/Band.tsx, 22 December 2026) and a keyboard: an octave to pick out a tune, played by touch, several keys at once. Advanced adds a choice of sound, chord buttons in the keys a church sings in, and a beat maker: sixteen steps of bass drum, snare and hi-hat, kept on the phone.

One audio clock for the whole folder, opened by the first tap (an iPhone allows nothing else), closed when the folder is left or the phone locks, and closed again after half a minute of quiet so it never runs in a pocket.

#### `components/music/PlayerPanel.tsx`

The full player: a record player (or a video's picture), the transport, and underneath it, in tabs, the things you choose from. Its parts are the rail's own (components/PlayerBar.tsx), and both drive the same element.

#### `components/music/Practice.tsx`

Practising a piece, on an instrument rather than in a program (asked for on 22 December 2026): bright, round and flat, and it moves when it is played. From the top down:

the paper the sheet, lit by a lamp where the music has got to the metronome its weight is the speed three big buttons Listen, Learn (it waits for you), Play (in time). Press one to begin, press it again to stop the candles lit by right notes; each brings another voice in the tuning fork gives a singer the first note Sing the keys go away and the phone listens; what you sing is drawn over the notes as a pencil line

THE TEACHER WAITS UNTIL THE END. While music plays in time only the notes caught are inked in; what was missed or wrong is ringed in red pencil after the last bar, because a correction in the middle of a line takes the eyes off it (docs/MUSIC-RESEARCH.md). The ear hears a wrong key at once anyway.

#### `components/music/PracticeKeyboard.tsx`

The piano under the sheet: as many keys as the piece needs, the ones to press lit from the front, a wrong one crossed for a moment. A key goes down when it is pressed, as ivory does. Several fingers play several notes. It scrolls itself to the notes that come next, because a finger on it is playing and cannot also be scrolling.

#### `components/music/ScoreView.tsx`

A score to learn a part from: its sheet, or every line drawn as notes on a strip (higher notes higher, longer notes longer), played by the phone, with your own part louder, any part silent, at any tempo, from any point you tap.

THE SHEET CAME LATER, AND WHY. Until 22 December 2026 there was only the strip: the library that draws notation brought 82 packages then. Its third version does not (docs/MUSIC-RESEARCH.md), and a PDF is its own sheet. The strip stays, a tap away: it shows one part against the others, which a person who does not read music can follow, and it needs no download.

Everything a person wrote into the file (titles, part names) reaches the screen as text, never as markup.

#### `components/music/SheetMusic.tsx`

Real sheet music on the screen, with the music moving on it: a line where playing has got to, and a mark on each note played. The sheet is either the PDF somebody opened, its own pages, or notation drawn for a MusicXML score (lib/music/engrave.ts). What moves uses only the map both give (lib/music/sheet-map.ts).

The line is moved by hand every frame, never through React, so a page of a thousand notes stays smooth on an old phone.

#### `components/music/SingTheNote.tsx`

Sing the note: the Tuner's practice, in its Advanced settings. Tap a key, sing that note and hold it, and the card says Perfect, Close, or Try again. A perfect note is rewarded: perfect pitch.

Asked for on 14 October 2026, and made this simple on 15 October 2026. So: a keyboard, a ring that fills while the note is held, a marker that shows how near the voice is, and one word. No settings. The owner's words and how a note is graded are at the top of lib/music/sing-the-note.ts.

The microphone is the Tuner's own, opened by the first key tapped and let go the same way; what it hears is measured on the phone and thrown away. The octave shown is remembered on the phone, as a convenience, and nothing else.

EVERY DEVICE (15 October 2026.). The card measures its own width: a phone shows one octave and the grade under the ring; a tablet or a computer shows two octaves and the grade beside it, so nothing needs scrolling to. On a computer a note can be typed (lib/music/computer-keys.ts: A S D F G H J K for the white keys, Z and X for the octave), and the letters are shown on the keys wherever there is a mouse to point with.

#### `components/music/TunerAdvanced.tsx`

The Tuner's Advanced settings: a trail of your voice, a drone to sing against, and notes as a transposing instrument reads them.

The trail draws only what the tuner has already measured; it keeps the last ten seconds in memory and nothing else, and forgets it when the folder is left. The drone is made on the phone like every other sound in the room.

#### `components/music/TunerPanel.tsx`

The Tuner folder: the note you are singing or playing, how far off it is, and a pitch pipe to give the choir its starting note.

The microphone is opened by lib/music/tuner.ts only after the round button is tapped, and released on a second tap, on leaving this folder, and when the phone locks. What it hears is measured on the phone and thrown away.

LET THE DESIGN SPEAK (15 October 2026). The owner. So the folder is a dial with the note in it and one round button, and every setting is a line of its own: the starting note, and the concert pitch, which opens when tapped. Nothing was taken away. And the same day, "make it more convenient to ALL devices": on a tablet or a computer the dial sits beside its settings, or beside Sing the note, so nothing is scrolled to. Concert pitch still plays the new A at every change (the owner, 4 October 2026.), and can still take its A from the organ or piano in the room.

#### `components/music/TunerStrings.tsx`

The Tuner's stripes and its strings.

THE STRIPES run to the left while the note is low and to the right while it is high, slower the nearer it is, and stand still when it is right: what a strobe tuner has shown since the 1930s, because an eye sees a crawl long before it sees a needle move by a hair.

THE STRINGS are the instrument's own. Play one and the tuner finds which it is; tap one to hear its note and tune only that. A tuned string is ticked.

#### `components/study/StudyAsk.tsx`

A question to be asked again later: written on a page (StudyInsertBar.tsx, More) or in Review itself.

#### `components/study/StudyBible.tsx`

The Bible beside the notes: read a chapter, tap verses, put them on the page, say them from memory.

The words come from lib/study/bible.ts, which reads them from the app's own files. This panel is fetched the first time somebody presses Bible (StudyRoomEditor), so nobody pays for it before that. What is read stays on this device: the place is kept only until the tab is closed, under the person's own id, so a shared tablet does not show the next person where the last one was reading.

#### `components/study/StudyBoardTools.tsx`

When a whiteboard's tools show, and what the room adds to them.

A CLEAN BOARD (28 October 2026). And the tools themselves are AFFiNE's own, so nothing here has to be learned twice.

So the board opens with nothing over it, and:

* DOUBLE-TAP OR DOUBLE-CLICK EMPTY BOARD: AFFiNE's dock of tools along the bottom, with the room's Undo, Redo and Hide tools beside it (a phone has no Ctrl+Z). The same again, Escape, or Hide tools puts them away. AFFiNE itself makes a text box on a double-click there; the room takes that gesture for the tools instead, and text is the T in the dock. * DOUBLE-TAP OR DOUBLE-CLICK A THING: AFFiNE's bar over it (colour, Lock, and ⋮ for the rest). A single tap only selects: handles to move and resize it, and no bar. AFFiNE would start typing on a double-click, and that closes its bar, so the room keeps that gesture for the bar; writing is still AFFiNE's own way in: tap a selected sticky note or text again, or Add text on a shape's bar. * RIGHT-CLICK, OR A LONG PRESS WITH A FINGER, on a thing: its bar with ⋮ already open. On empty board: the dock, and a short menu for the board (Undo, Redo, Select everything, Show everything).

#### `components/study/StudyFiling.tsx`

Filing a page: its folder and its tags, behind one button that says what they are for.

REPORTED on 27 October 2026. Two empty pill-shaped boxes between the title and the writing read as part of the page, said nothing about what they were for, and pushed the writing down.

So filing is one quiet button under the title that says where the page is filed ("Not filed yet", or "In Romans study · 2 tags"). Pressing it opens both fields with a sentence and an example each: a folder is a drawer that keeps pages together; a tag is a word to find a page by later. Nothing about how they work changed, and the shelf still filters by both.

#### `components/study/StudyFurniture.tsx`

The things that make the study room look like a study.

ASKED FOR on 20 October 2026: a shelf of books over the bookcase, a reading lamp over the desk, and a ribbon bookmark on the open page. On 16 November 2026 the room was asked to look finished rather than drawn, and the shelf and the lamp went; the ribbon on the page you are writing on stays.

DRAWN HERE, INLINE, AND NOTHING ELSE. No image is downloaded (the room must open with no signal), nothing here can be tapped or read aloud (each is aria-hidden and pointer-events: none in study-shell.css), and each is only drawn where there is room for it, so a 360px phone gives every pixel to the writing.

#### `components/study/StudyGuided.tsx`

Guided study (lib/study/guided.ts): a passage read aloud by a person, each verse lit as it is spoken, then four questions, one to a screen.

#### `components/study/StudyInsertBar.tsx`

The way to add something to a page, without a `/` key and without hunting.

REPORTED, WITH A PHOTOGRAPH OF AN ANDROID PHONE: the `/` typed into the page and sat there as a character. A phone's on-screen keyboard sends composition events, not the keydown BlockSuite's slash menu waits for, so this bar is the way in on a phone and sits beside `/` on a computer. A bar this app draws itself is one a browser walk can open, press and assert on.

THEN, ON 27 OCTOBER 2026, the other half. The ten buttons in a row that scrolled sideways (with arrows to find the rest) became:

* FOUR, ALWAYS THE SAME, each a picture and a word: Heading, List, To-do, Quote. What a first page of notes is made of, on one line on any phone; * and MORE, which opens every other thing as a card that shows what it makes ("1. 2. 3. in order", "Rows and columns"), so nothing has to be guessed from its name. Two new ones came with it: Today's date, and a Picture from the phone or computer.

#### `components/study/StudyMemory.tsx`

Words to say from memory, with more of them hidden at each step. A gap shows its word when tapped. Used beside the Bible (StudyBible.tsx) and on a verse's card in Review (StudyReview.tsx).

#### `components/study/StudyModeSwitch.tsx`

Simple or Advanced, in the Explorer's study room.

ASKED FOR (7 October 2026).

SIMPLE IS WHERE EVERYBODY STARTS. Until 28 October 2026 it hid Starred, the Journal, folders, tags, saved views, the star and Markdown in and out. Then:

So both modes have every feature, and ADVANCED adds the Templates gallery (components/study/StudyTemplates.tsx). Switching never hides or changes anything written.

The room's own segmented control, so it looks like the rest of the room, and remembered on this device as the study-writing switch is (WritingMode.tsx).

#### `components/study/StudyReading.tsx`

Reading a book in the Study Room: choose a PDF, read it as a book, as words or as a scroll (components/PdfReader.tsx), and turn what you read into something kept: what it means in your own words goes to a page of notes for that book, and a question about it goes to Review.

THE FILE STAYS ON THIS DEVICE, in My Files, where it already may be. A study room holds small things in the church's database (lib/study/blob-source.ts); a whole book is not one of them.

#### `components/study/StudyReview.tsx`

Review: the box of cards on the desk. What was put away comes back one card at a time: try to remember, look, and say how it went. That last tap is what decides when it comes back (lib/study/review.ts, which also says why there are no scores and no streaks here).

#### `components/study/StudyRoom.tsx`

The study room, and the gate that keeps it from costing everybody.

WHAT IT IS: AFFiNE as a room of its own, like the library page, with the whole editor under the Hope Beacon brand.

FOR EVERYBODY SINCE 20 OCTOBER 2026, no longer a Beta. A Guide preparing a study, a Director's notes on a sermon: the room is each person's own, whoever they are. What it holds is still theirs alone (study_docs and study_blobs are owner-only); a Guide sees only that their Explorer has been working, never what they wrote (study_room_pulse).

THE ONE RULE OF THIS FILE. The editor is the heaviest thing in the app -- around 800 kB gzipped against roughly 540 kB for everything else put together. It is loaded here with next/dynamic and ssr:false, which is what puts it in its own chunk and keeps it out of the shared bundle. A plain import instead of this one would put it on the sign-in screen.

#### `components/study/StudyRoomEditor.tsx`

The study room: a workspace of pages, and the editor for one of them.

The page list is light and the editor (BlockSuite/AFFiNE, over a megabyte) is heavy, so the editor's modules are loaded with `await import(...)` only when a page is opened. This file is imported only by components/study/StudyRoom.tsx through next/dynamic (ssr: false); importing it anywhere else puts the editor on every screen (tests/the-study-room-is-paid-for-on-arrival.mjs).

BlockSuite ships pieces rather than an editor at this version, so this is the minimum assembly from its playground: block registrations, a store manager, a view manager, a standard scope, and Lit rendering into a div.

#### `components/study/StudyShelf.tsx`

The shelf: every page in the room, before you open one.

ASKED FOR, WITH A SCREENSHOT OF AFFiNE'S OWN "All docs": a list of documents with a preview line and a date, a star on each, grouped by when they were last touched, with a search over the top --

WHY A LIST AND NOT THE TABS THIS REPLACED. A strip of chips is fine for three pages and useless for thirty: no preview, no dates, no order, nothing to search, and on a phone the eleventh page is off the side of the screen with nothing to say it exists. The library room in this app already solved the same problem the same way, which is exactly why it was named in the request.

GROUPED BY WHEN, NOT BY NAME. It is how somebody looks for the page they were writing on Tuesday. Alphabetical order helps when you know what a thing is called, and a study room is full of pages nobody has named.

#### `components/study/StudyStart.tsx`

Start studying: four ways in, at the top of the room, in Simple and Advanced.

ASKED FOR ON 16 NOVEMBER 2026: the room read as a prototype -- a list of pages under drawn furniture -- when it should feel like a finished, calm place to study, simple to use, and hands-on for somebody who studies on paper as much as for somebody who studies on a screen.

SO THE FIRST THING IS WHAT YOU CAN DO, not what you already have. Each card makes a page already laid out (lib/study/templates.ts) and opens it, so the first tap is the start of the study rather than a blank page to stare at:

Bible study on screen: read, notice, understand, live it Study on paper pen and paper: the steps for the notebook, then a photo Sermon notes either way, during the sermon Today's journal the day's own page (the room's Journal)

#### `components/study/StudyTags.tsx`

The tags on the page somebody has open.

ASKED FOR, IN THE SCREENSHOT OF AFFiNE'S "All docs": a tag on each row and a list of tags to filter by. The field has been in BlockSuite's own DocMeta all along; nothing had ever written to it.

THE INPUT OFFERS WHAT THE ROOM ALREADY USES, which is the whole difference between a tag list and a pile of near-misses. Left to type it fresh, somebody writes "Romans", "romans" and "Romans 8" over three weeks and ends up with three tags that mean one thing. The datalist puts the room's own tags under the cursor, and `withTag` folds a difference in capitals into whichever spelling got there first.

IT IS UNDER THE TITLE, NOT BEHIND A MENU. A tag added later is a tag never added: the moment somebody knows what a page is about is the moment they name it, and that is the moment the title is being typed.

#### `components/study/StudyTemplates.tsx`

Templates: a new page already laid out, chosen from a gallery on the shelf.

ASKED FOR on 28 October 2026. Simple and Advanced became the same room, and Advanced was given office tools for teaching and for office and staff work. The pages themselves are data in lib/study/templates.ts; this is only the gallery that shows them.

BEHIND ONE BUTTON, as filing is (StudyFiling.tsx). Ten cards above the list of pages would push somebody's own writing below the fold on a phone, so the gallery stays shut until asked for and shuts again once a template is used.

A CARD SAYS WHAT THE PAGE IS FOR, not only its name: "Attendance" is clear to a teacher, and the line under it says what is on the page before anybody commits to making one.

#### `components/study/StudyWorkspaceShell.tsx`

The Study Room as a room you walk into, and walk back out of.

ASKED FOR, IN THESE WORDS.

So it takes the screen. Not a card on a page with the app's rails either side of it, competing for a 360px phone with a header, a left rail and a right rail: the workspace fills the window, and one clearly marked way out puts somebody back in the app.

WHY AN OVERLAY RATHER THAN A DIFFERENT SHELL. The screen still has to be behind the same gate as every other live screen -- signed in, an Explorer, the same redirect when they are not -- and that gate lives in LiveAppShell along with the chrome. Rendering over the top keeps one authorisation path for the whole app rather than a second one written for this room, which is the kind of duplicate that ends with a screen nobody remembered to protect.

#### `components/talk/CallScreen.tsx`

One call screen for a real call and the tutorial's. Report sits at the top, in words, and hang-up at the bottom: never side by side, so neither is pressed while reaching for the other (AGENTS.md: the report route travels with every room where people reach each other).

#### `components/talk/ChatAttachment.tsx`

One attachment in a conversation, drawn the same way on both halves.

A PICTURE LOOKS LIKE A PICTURE, A VOICE MESSAGE PLAYS, A FILE IS A CARD. Decided by the mime type both halves already store:

image -> the picture itself, rounded, with no bubble around it; a tap opens it full screen inside the app (ImageViewer), not in a new browser tab that leaves the conversation behind audio -> a player: play, a bar to move through it, the length. A voice message (lib/talk/voice.ts) says "Voice message"; an audio file somebody chose says its name video -> the sample app only (the live store refuses video); plays inline other -> a card with the file's name and size, which opens it

WHERE THE BYTES COME FROM IS THE CALLER'S BUSINESS. The live half signs a short-lived URL for a private file; the sample half makes a URL from bytes kept on this device. Both arrive here as `load()`, and `release()` lets the sample half free its URL when the picture leaves the screen.

#### `components/talk/ChatView.tsx`

The conversation, drawn by both halves of the app: the sample church (components/Chat.tsx) and the live app (components/live/shared.tsx) only fetch and save; everything shown is here.

Bubbles group into runs; time and receipt sit inside the bubble; hold, right-click or ⋯ opens React/Reply/Copy/Edit/Delete; swipe right to reply; one to three emoji are drawn large. Only one read receipt (see `lastMine`).

#### `components/talk/Composer.tsx`

Where a message is written: one rounded bar, the way every chat app has it.

ASKED FOR ON 1 OCTOBER 2026, the composer ringed in red on a phone: a boxed paperclip, a tall grey field, and a pale circle that looked switched off. Now:

[paperclip] ( Write a message… ) (●)

* A smiling face beside the paperclip opens emoji, stickers, effects and the chat's look (components/talk/ExpressionPanel.tsx), since 14 November 2026. Like the paperclip it stays OUTSIDE the form, for the reason at the foot of this comment. * The paperclip is a plain icon, not a box. It is still a full-size target, and still says "Attach a file" to a screen reader. * The field is a pill that grows with what is typed (MessageBox: emoji by :name, Enter to send on a computer, Return for a new line on a phone). * ONE ROUND BUTTON, and it says what it will do. Empty: a microphone, to record a voice message, where the browser can. Something typed: a solid Send. Changing a message: Save. Never a faded circle that looks broken.

#### `components/talk/DemoCall.tsx`

The tutorial's call: the real call screen with nobody on the other end. No backend, so nothing rings and no camera or microphone is asked for.

#### `components/talk/Dock.tsx`

The chat bubble's frame: the bubble, the sheet it opens to, the one header inside it, and the list of conversations. Drawn by BOTH halves of the app.

ONE FRAME FOR TWO HALVES. The live bubble (components/live/TalkDock.tsx) and the sample one (components/DemoTalkDock.tsx) fill it with their own data -- the live database, or the sample store -- and nothing else. The tutorial and the sample app are what a church is shown before it signs up; a bubble that looked or moved differently there would be teaching the wrong app.

WHY THE CHAT LIVES HERE NOW. Asked for on 30 September 2026, with a screenshot of a Guide's Talk tab: The pages keep the appointments; the bubble keeps the talking, and the way to report travels with it into the header.

ONE HEADER, NOT TWO. The live bubble had a navy strip saying "Talk" with Exit on it, and under that the surface's own strip with the name and "All" -- two bars, two ways out, on a panel that is small on a desktop. It is one bar now: back to the list when there is one, who you are talking to, Report, and close.

#### `components/talk/ExpressionPanel.tsx`

Emoji, stickers, an effect for the next message, and your chat's look.

ASKED FOR ON 14 NOVEMBER 2026 (lib/talk/expression.ts has the reasons and every list). One panel, opened from the smiling face beside the paperclip, with four tabs. It sits between the thread and the message bar, so nothing floats over the conversation and the bar never moves from under a thumb.

Emoji adds to what you are writing. Nothing is sent. Stickers one tap sends it, as a reply if you were replying. Effects chooses what the NEXT message arrives with; a chip above the bar says so, with a way out. It never plays for somebody who has asked their device for less motion. Look your bubble colour and the ground behind the chat, on this device only, seen only by you.

Every target is 44px or more, and the tabs are a real tab list a keyboard can walk with the arrow keys.

#### `components/talk/MessageButton.tsx`

"Message them": the way into a conversation from a page about one person.

The conversation used to be ON these pages, above the appointments, so a Guide or an Explorer scrolled past the whole thread to arrange a time. It lives in the bubble now (components/talk/Dock.tsx), and this opens the bubble straight at the right person -- on both halves of the app, since the sample and the live pages draw the same button.

#### `components/talk/MessageMenu.tsx`

What you can do with one message: react, reply, copy, change or take back.

ONE MENU, OPENED THE WAY EVERY MESSAGING APP OPENS IT. Hold a message on a phone, right-click it on a computer, or press the small ⋯ beside it (which a keyboard reaches too). It used to be two underlined links -- Edit, Delete -- inside every message you had ever sent, which made each of your bubbles two lines taller and put a red word in the middle of the conversation. Asked for on 1 October 2026 with a screenshot of exactly that.

A SHEET FROM THE BOTTOM OF THE CONVERSATION, at every size. On a phone that is where the thumb is; in the desktop panel it is the same panel. The message it is about is lit where it sits AND quoted at the top of the sheet: lifting the bubble above the dimmed thread put it on top of the reactions whenever it sat low on the screen (seen in the first screenshot), and a quote is never in the way.

#### `components/ui.tsx`

*No header comment.*

## A.3 Libraries

#### `lib/about-you.ts`

The two questions with a fixed set of answers.

WHY THEY BECAME LISTS. Gender and Status were open text boxes, and six people had answered before this changed: `Female`, `male`, `M` for one, and `Married`, `S` for the other. Five different shapes from six people, which is what an open box gets you — and it makes the answers useless for anything except reading one at a time, because "M" and "male" and "Male" do not group.

KEEPING WHAT SOMEBODY ALREADY WROTE IS THE HARD PART, and skipping it is how this kind of change quietly destroys data: render a `select` whose value is `M`, and the browser shows the FIRST option instead, so the next time that person saves anything at all their answer silently becomes "Male" — or blank. They were never asked and never told. `optionsFor` therefore carries any existing answer into the list, so it stays selected and stays theirs until they choose to change it.

#### `lib/activity.ts`

The church activity billboard — "what's happening", composed from real demo data rather than a hardcoded list.

The hard rule here is the same one the /church board has always kept: the shared feed shows NO individual seeker's private journey. A milestone is celebrated in the aggregate — "someone reached the Care stage" — never "John reached Care". A seeker glancing at the billboard learns the church is moving, not who is where. Anything that needs a name to be useful (a new sign-up to vouch for, an approval to grant) is not in the shared feed at all; it lives in the privileged strip below, which only Admin and Executive ever see, and only because acting on it is their job.

#### `lib/after-meeting.ts`

What comes after a time together: "Did you meet?", then "Same time next week?"

MEETING AGAIN IS THE HARD PART (23 December 2026). People who keep meeting are the ones who keep walking together, and the moment somebody says "we met" is the moment the next one is easiest to agree. Until now the question was folded away inside the Appointment record, and nothing was asked after.

NOTHING IS SENT FOR ANYBODY. The offer fills the form in. A person looks at it, changes what they like and presses the button, and the other person still says yes or no. IT GOES QUIET. Once something is arranged, or after three weeks, the offer is gone. It is never a reproach.

Both halves of the app use this one file (components/AfterMeeting.tsx).

#### `lib/alert-sound.ts`

Beacon's own notification sound.

No web app can choose the sound of the phone's own notification: the standard offers only `silent`. So with Beacon on screen we play our sound and show the notification silently; otherwise the phone's sound plays. On screen only, because a page's sound follows the media volume on Android, not the ringer. Sent straight to the speakers, so an iPhone's silent switch mutes it.

#### `lib/analytics-trend.ts`

*No header comment.*

#### `lib/app-search.ts`

What the search box in the header can find (components/AppSearch.tsx).

Asked for on 12 November 2026. So it finds rooms, every Settings card, every look by name, and every help answer word for word. It is built from the app's own text, held in the browser, and sends nothing anywhere: no member's data is in it, and nothing typed leaves the device.

#### `lib/app-update.ts`

*No header comment.*

#### `lib/apple-install.ts`

What an Apple device calls the thing everybody else calls Install.

THE ASK, from the owner.

They are right, and the code already half knew it. InstallPrompt carries the note "Apple has no programmatic install, so Install now cannot install", and the button was labelled Install anyway. On an iPhone or iPad the control is called Add to Home Screen; on a Mac it is Add to Dock. Neither menu contains the word Install anywhere, so somebody told to press Install goes looking through a Share sheet for a word that is not in it, and concludes the app is broken rather than that the instruction was wrong.

THE THREE ARE NOT ONE. An iPhone and an iPad were treated as a single case and they are not: the Share button is at the BOTTOM of Safari on an iPhone and at the TOP, in the toolbar, on an iPad. A Mac has no Share button in the steps at all, it has a menu bar. So they get three sets of words.

#### `lib/appointment-calendar.ts`

One appointment on somebody's own calendar.

Asked for on 23 December 2026. Two ways, the same two as a night of meetings (lib/calendar.ts): a calendar file, made on the device and sent nowhere, and a Google Calendar page with it filled in, for the person to save.

THE EXACT MOMENT, unlike a church program. Two people may be in different countries, so the time is written in UTC and each calendar shows its own. TWO REMINDERS, a day and an hour before, in the file. Reviews of clinics' reminders found more than one works better than one. NO NAME AND NO NOTE. Calendars are shared with families and employers, and who somebody meets with about faith is theirs to tell. The title is what the two of them wrote.

#### `lib/auto-update.ts`

When is it safe to reload the app out from under somebody?

Pulled out of components/AutoUpdate so it can be exercised directly. The end-to-end suite can prove the app does NOT reload while a message is half-written, but it cannot reliably prove the opposite half — that a cleared box lets the update through — because that needs a genuinely newer service worker waiting, which a single-build test harness does not have.

A test that only ever demonstrates the blocking case would pass just as happily on a guard that blocks FOREVER, which is a real bug wearing the costume of a working one. So the decision lives here, in a function with no timers and no side effects, and both answers get asserted.

#### `lib/awake.ts`

The screen stays lit while somebody is using it without touching it: a hymn on a music stand, or a phone in the middle of a table.

#### `lib/backend/feedback.ts`

Where feedback goes — and the one place this app talks to a server.

THIS FILE IS THE POINT OF THE PROJECT, so it is worth reading even if you skip everything else.

Open Sentry Beacon has no backend. Every screen runs from a store in the browser, so the app installs, works offline and demonstrates itself with no account, no database and no configuration. That is deliberate: a church should be able to try the whole thing before deciding anything.

But a real deployment needs somewhere for a member's message to actually go. Rather than pick a provider for you — Supabase, Firebase, a mailbox, a spreadsheet, a self-hosted API — the app asks a SINK. The default one keeps everything on the device. Swap it for your own in one call and nothing else in the app changes.

#### `lib/backup.ts`

Data export / backup for a church.

The whole point: the church owns its data. It can take a full copy out whenever it wants (a real safety net), and put a copy back (restore). Kept dependency-free — a backup is just JSON, a roster is just CSV, both readable with tools every church already has (Notepad, Excel, Google Sheets).

#### `lib/before-you-meet.ts`

"Before you meet": what a Guide reads in the minute before sitting down with one Explorer, and the two things kept afterwards.

REMEMBER the Guide's own last note, and what this person asked prayer for ASK one question about what they said they would try OPEN the next lesson they have not finished PRAY one line of Scripture (King James Version)

NOTHING NEW IS STORED. What to remember is one of the Guide's private notes; what they will try is one of the Guide's own follow-ups. Both are readable by their author alone, by database rule. No score, no count, nothing for a leader, and the Explorer is never shown that it exists.

A NOTE NEVER BECOMES A MESSAGE. The question is made from what they said they would try, never from a private note or the words of a prayer request.

#### `lib/brand.ts`

*No header comment.*

#### `lib/build-info.ts`

GENERATED by scripts/stamp-build.mjs before every build. Do not edit. One value per build, imported by both the browser bundle and the server route so the two can never disagree about which build is running.

#### `lib/calendar.ts`

Putting a Sabbath program or a series of meetings on somebody's own calendar.

Asked for on 2 October 2026.. Two ways, both free and both the person's own act:

* A CALENDAR FILE (.ics, the iCalendar standard, RFC 5545). Every calendar takes one: an iPhone or a Mac adds every event in it with one tap, Outlook opens it, Google Calendar imports it (on a computer: Settings, Import), and most Android calendars open it from the download. One file holds every night of a series, so a week of meetings is one tap, not seven. * A GOOGLE CALENDAR LINK, for one night or one part, which opens Google Calendar with the event filled in for the person to save. That sends the event's words to Google when it is tapped, which the privacy notice says.

What this is not: a calendar that updates itself when the program changes. That needs an address on a server that every calendar polls, and programs live on the planner's device. Download the file again after a change.

#### `lib/canonical.ts`

*No header comment.*

#### `lib/celebrate.ts`

A small celebration when an Explorer finishes something.

Asked for on 13 November 2026.

A screen calls celebrate('Lesson read!') at the moment something is done; components/Celebration.tsx, mounted once in each shell, draws it. Five kinds, and never the same one twice in a row, so it does not become wallpaper. With reduced motion asked for, the words show and nothing moves.

#### `lib/church-tools/ask.ts`

How a church's own tool asks the church's own server: one function in the church's own backend, called `church-tools`, reached with the person's own sign-in. No key is ever in the app, and no other address is contacted: the security policy (next.config.mjs) would refuse one.

#### `lib/church-tools/contract.ts`

The shape of a tool a church adds to its own copy, for its Guides and leaders.

THE APP MAKES THE PLACE AND SETS ITS LIMITS; THE CHURCH BRINGS THE TOOL (23 December 2026, docs/CHURCH-TOOLS.md). A tool may be a calculator, a form, or an assistant the church runs itself. None of them is in this project.

GUIDES AND LEADERS ONLY. An Explorer never has one, whatever a tool asks for. A TOOL IS HANDED NO MEMBER'S DETAILS. It gets the role of the person using it and a way to ask the church's own server. What it knows is what is typed. THIS IS WHAT IS SHOWN, NOT WHAT IS ALLOWED. The church's server checks who is asking again, for itself, every time.

#### `lib/church-tools/none.ts`

What this project ships in the place for a church's own tools: nothing. A church that builds its own copy puts its tools in `church-tools/`, which git ignores here, and the build takes those instead (tsconfig.json, "@church-tools"; docs/CHURCH-TOOLS.md).

#### `lib/church-tools/rooms.ts`

The Office's subroom for a church's own tools, when this person has one to find in it. Apart from the room itself, so the Office stays light.

#### `lib/demo/drawings.ts`

The sample app's drawings, kept in this tab and nowhere else.

WHY NOT IN THE SAMPLE DATABASE. That database is one JSON value written to localStorage on every single change anybody makes, so a picture stored in a row would be re-written with every tap, and a few drawings would fill the five megabytes the whole sample church has to live in. tests/realtime-and-media.mjs forbids file bytes in lib/demo/store.tsx for exactly that reason, and caught this on 28 September 2026.

WHY NOT IN INDEXEDDB, where the sample app keeps its photos. WebKit refuses to store a picture there under the conditions CI runs it in (see tests/e2e/webkit-idb-probe.js), and the drawing walk runs on WebKit.

So a drawing lives in this tab's sessionStorage, written once, under an id the series row points at. It lasts until the tab is closed, which is what the builder says, and it is honest for a sample: nothing in the sample app is meant to be kept. The live app keeps a drawing as a file on the study.

#### `lib/demo/sample-places.ts`

Places the sample app suggests when somebody tries booking a meet-up.

The sample app talks to nothing (tests/no-backend.js), so it cannot ask a map service. It searches this list instead, which is enough to show what the live app does: type part of a name, see where each one is, tap one to pin it.

Public landmarks only -- a cathedral, a mall, a park -- never a home or a person. The coordinates were looked up on OpenStreetMap on 26 September 2026, so Check it on the map opens the right spot. Two cathedrals in two cities are here on purpose: typing "cathedral" shows why the address line matters.

#### `lib/demo/seed.ts`

*No header comment.*

#### `lib/demo/store.tsx`

*No header comment.*

#### `lib/discover.ts`

Discover: cards on Home for apps and study sites worth opening. Each can be skipped (×) or kept in the person's Pocket.

APPS ONLY, NEVER NEWS (the founder, 17 November 2026). News and stories from the wider church belong to Church & Mission Updates, and only there, so the two never show the same thing twice.

WHERE THE LINKS COME FROM. A study site is a recommendation, and who recommends what is each church's decision, not this project's. So the code ships no list of its own: a deployment names its sites in NEXT_PUBLIC_DISCOVER_LINKS (see .env.example), one per line or separated by semicolons, as `Title | https://address | One line about it`. Every address goes through the same gate as anything typed into the Pocket (tidyUrl, then pocketRefusal), so a setting cannot smuggle in what the Pocket refuses. Unset, Discover shows nothing at all.

#### `lib/drafts.ts`

Unsent messages survive leaving the screen.

WHAT THIS IS. You start writing to somebody, get interrupted, and go and look at a lesson — or your phone locks, or the browser drops the tab to save memory, which phones do constantly. When you come back, what you had written is still in the box. Delete it all and the draft goes with it, so an empty box stays empty and nothing lingers to surprise you next time.

WHY IT NEVER LEAVES THE DEVICE. A draft is the most private thing in this app. It is a half-finished thought, often the hardest one somebody has tried to put into words, and frequently it is deleted rather than sent — that deletion is a decision, and it has to be real. So drafts live in this browser's own storage and are never written to the database, never sent to the church, and never readable by a Guide, a Director or anybody else. There is deliberately no server side to this file.

#### `lib/drawing-file.ts`

A drawing made in a study, as a file: a picture anybody can open, that the person who drew it can open again and keep drawing.

WHAT THE FILE IS. An ordinary PNG, so an Explorer taps it and sees a picture on any phone, with nothing to install. Inside it, in one text chunk, is the drawing itself -- the shapes, the arrows, the words -- the way Excalidraw writes it with "embed scene". That is what lets "Change drawing" reopen it as shapes rather than as a flat image to scribble over.

HOW IT IS KNOWN. By its name ending `.excalidraw.png`, which is Excalidraw's own convention for exactly this kind of file, and by that chunk being in it.

WHY THIS FILE STRIPS IT BEFORE IT IS SENT. Every picture that leaves somebody's device goes through lib/live/shrink-image.ts, which re-draws it so any hidden location goes with the old copy. A re-drawn drawing loses its shapes too, so a drawing is let through -- but only as the picture and the drawing. A PNG can carry other chunks (a camera's EXIF, a colour profile naming a device, free text), so everything else is cut out here. A photo renamed to look like a drawing therefore still arrives with nothing in it but its pixels.

#### `lib/engagement.ts`

*No header comment.*

#### `lib/epub.ts`

Reading an EPUB on the device: open the book, find its chapters, and make each chapter safe to show.

ADDED ON 15 NOVEMBER 2026: a book kept in My Files could not be read in the app at all, only downloaded.

AN EPUB IS A WEBSITE IN A ZIP, WRITTEN BY SOMEBODY ELSE. Its chapters are XHTML that can carry scripts, event handlers, forms, remote pictures and style sheets that call other servers. Three layers keep that out, and each one holds if the others fail: 1. THE ALLOWLIST (here). A chapter is rebuilt tag by tag from a short list of reading tags; everything else is dropped, and only a few attributes survive. A link never leaves the book; a picture is read out of the book itself and inlined, so nothing is ever fetched from anywhere. 2. A CONTENT SECURITY POLICY INSIDE THE CHAPTER ("default-src 'none'"): nothing loads but pictures that are already in it. 3. THE SANDBOX on the frame that shows it (components/EpubReader.tsx), with no scripts allowed, so even a hole in 1 and 2 cannot run code.

#### `lib/evangelistic-meeting-docx.ts`

Evangelistic meetings as a Word document (.docx), written in the browser.

The same small, hand-written Word file as the Sabbath program's (lib/sabbath-program-docx.ts says why it is written by hand, and why the order of every element matters), with what a series needs on top:

* A LIST HAS ITS OWN COLUMNS, one to six, so its table is as wide as the page with the columns sharing it, and its header row repeats when a long list runs onto the next page. * THE MEETING'S OWN LOOK: its colour on the title, the headings and their rules, and its heading face. A colour too pale to read as words draws the rules only, and the words are written in ink (lib/evangelistic-meeting.ts, wordColour). The faces are Georgia, Arial and Verdana, which Word, Google Docs, Pages and LibreOffice all have: nothing is embedded or fetched. * TWO COPIES. What is shared leaves out every team-only block; the team's copy has them all, marked.

#### `lib/evangelistic-meeting-picture.ts`

Evangelistic meetings as a picture: one night's program, or the whole series at a glance, for a group chat, a phone's gallery, or Canva's free Upload.

Drawn on the device, like the Sabbath program's picture (lib/sabbath-program-picture.ts), in the meeting's own colour and heading face. It is always what is shared: a team-only block is never drawn.

A LIST'S COLUMNS ON A PICTURE. A list can have up to six columns, and six columns of text do not fit 1080 pixels at a size anybody can read on a phone. So a line is drawn as its first column, in bold on the left, and the rest of it on the right, joined by a dot: "7:00 PM | Song service · David Cruz". The Word file keeps the real columns.

#### `lib/evangelistic-meeting.ts`

Evangelistic meetings: a series of nights, each planned however the church plans it, kept on the planner's own device and shared as a post.

ASKED FOR on 2 October 2026. The owner then chose all four kinds of freedom offered:

* BLOCKS. A night, and the series as a whole, is a list of blocks the planner chooses and orders: a list, a paragraph, a checklist. "A program", "a team" and "a schedule" are only lists with their columns already named. * THEIR OWN COLUMNS. A list names its own columns, up to six, where the Sabbath program has its fixed three (what, details, who). * MANY NIGHTS. Each night has its own date, time, topic and blocks, and one night can be copied to make the next. * THEIR OWN LOOK. A colour and a heading style for the Word file and the picture.

KEPT ON THE DEVICE AND SHARED AS A POST, the owner's choice, exactly as the Sabbath program is (lib/sabbath-program.ts says what that gives and costs).

#### `lib/faq.ts`

The FAQ, written once. The public page (app/faq/page.tsx) and Settings, Help both render it through components/Faq.tsx. Every answer must stay true to the code: limits are read from the modules that enforce them, and the oversight answers reuse lib/oversight.ts word for word, as the invitation does. Deployment-specific facts (hosting country, the DPO) belong in the church's privacy notice, so answers point there.

#### `lib/feedback/hand-on.ts`

Feedback, reviewed by a person and handed on: to the reviewer, to a developer, or to an AI tool.

ASKED FOR on 28 October 2026.. The owner chose who reviews (Directors and the Executive Director, who already have the Feedback inbox), all three ways out (a brief to copy, a GitHub issue, a file for AI tools), and that the sender sees what happened to what they sent.

A PERSON CHECKS IT FIRST, AND THAT CHECK IS ALSO A PRIVACY STEP. Feedback is written by members and can name people. Nothing in this file reads the member's own words, their name or their contact: everything handed on is built from the reviewer's SUMMARY, which the reviewer writes (starting from the message) and is told to keep free of names. As a second guard the summary is scrubbed of anything shaped like an email address or a phone number before it leaves.

#### `lib/feedback/on-this-device.ts`

Feedback on the sample side of the app: what was sent from this device, and what a reviewer here has done with it.

The sample has no database. Feedback sent from it is kept on the device (lib/backend/feedback.ts, localFeedbackSink), so the sample's inbox reads it from there, and keeps each write-up and status beside it under a key of its own. That way somebody trying the walkthrough can send feedback as an Explorer, review it as a Director and see the result as the sender, with the same screen the live inbox uses (components/FeedbackReviewInbox.tsx).

The same rules as the live table hold here because the same code builds what is handed on (lib/feedback/hand-on.ts): nothing leaves before a write-up, and the write-up never carries the sender's own words.

#### `lib/folders.ts`

Folders for the Office's own documents, as plain functions: a folder is a name on an item, and these group by it. components/Folders.tsx draws them.

#### `lib/forgotten-places.ts`

Rooms and places somebody deleted from "Used before", on this device.

The appointment they came from is kept: it is the other person's record too. What is written down here is a short code for the place, never the place, so deleting an address does not leave a copy of it behind. One used again in a later appointment comes back, as it would in any history.

#### `lib/guide-commitments.ts`

The Guide commitments: what a Guide promises before walking with anyone.

Short on purpose, and firm on purpose. Each line is one thing a Guide does or never does, in words a volunteer cannot misread.

SINCE 16 NOVEMBER 2026 THEY ARE AGREED IN THE INVITATION E-MAIL, which carries a copy (supabase/functions/invite/email.ts, held equal by tests/invite-emails.mjs), and read again in Settings (components/SourceCard.tsx). The app no longer stops a Guide on their desk to sign them.

#### `lib/home-plans.ts`

A shared Sabbath program or evangelistic meeting on Home: one announcement card each, never a blog post.

Asked for on 13 November 2026.

Sharing a plan posts it on the blog, because the blog is how it reaches each Explorer's phone and stays there without a signal (This Sabbath reads it from there). Home no longer lists those posts under From the blog. In their place, Announcements carries at most two short cards, the coming Sabbath's program and the newest meetings, and each opens This Sabbath, where the whole order of service is.

#### `lib/home-worship.ts`

Ten minutes at home: something to sing, one reading, something to talk about, and a prayer, with nothing to prepare (docs/TEN-MINUTES-AT-HOME.md).

THE SAME READING FOR EVERY HOME ON THE SAME DAY. It comes from the calendar, so nothing has to be remembered about anybody, and two homes can talk about it.

NOTHING IS KEPT AND NOTHING IS COUNTED. No tick, no days in a row, no list of who opened it, on the device or anywhere else. A copy must not add one.

Four weeks, Sunday to Sabbath. Friday's reading welcomes the Sabbath. The words are the King James Version (lib/home-worship-text.json).

#### `lib/i18n.tsx`

*No header comment.*

#### `lib/in-touch.ts`

"Already in touch": a Guide's own word that they phoned, or met after church, so the app stops saying it has been quiet (lib/turn-first.ts).

Only a time, on this device, under the Guide's own account. It says nothing about what was talked of, nobody else can see it, and signing out removes it (lib/reading-place.ts, forgetEveryPlace).

#### `lib/legal.ts`

The Terms of Use and the Privacy Notice: which version is current, and whether somebody has agreed to it.

ASKED FOR on 28 October 2026.

WHAT "PROFESSIONALLY" MEANS HERE, point by point: * BOTH DOCUMENTS ARE ONE TAP AWAY FROM THE BOX, as links that open beside the form, so nobody agrees to something they could not read. * THE BOX STARTS UNTICKED and the button waits for it. A box that arrives ticked is not agreement. * AGREEING TO THE TERMS IS SEPARATE FROM THE PERMISSION TO KEEP SENSITIVE INFORMATION (components/live/ConsentWording.tsx). The Data Privacy Act wants that consent specific and on its own, not folded into terms. * WHAT WAS AGREED IS RECORDED: the version of each document, and when, stamped by the database's own clock (20261028120000_what_was_agreed_is_recorded). * A CHANGED DOCUMENT IS ASKED ABOUT AGAIN. Raise a version below and everybody meets the agreement step once more, with what changed, before the app opens (components/live/ConsentStep.tsx, the sample's components/ConsentHost.tsx).

#### `lib/lesson-to-study.ts`

A lesson carried into the Study Room, and a page carried out of it.

Asked for on 23 December 2026: a lesson could be read and ticked, and that was all. Now it can be studied: one press makes a page in the reader's own room with the lesson at the top and open questions to answer under it. A Guide can go the other way, from a page they wrote to a lesson to share.

CARRIED IN MEMORY AND NOWHERE ELSE. Not in the address, which is kept in the browser's history and can be passed on; not on the device; not in the database. It is taken once, by the account that packed it, and is gone.

ONLY WORDS ARE CARRIED. A lesson is written by somebody else, so it goes on the page as plain text: nothing in it can become a picture to fetch or a block of its own making.

#### `lib/lessons.ts`

*No header comment.*

#### `lib/linkify.ts`

Turn the links people type into links they can tap.

Somebody shares a passage, a video, a church notice — and until now it landed as dead text that the other person had to select, copy and paste into a browser. On a phone that is a genuine barrier, and the people this app is for are not the people who will bother.

THIS IS AN INJECTION SURFACE, AND IT IS BUILT LIKE ONE.

Everything below takes text that one member typed and renders it into a screen another member is reading. The obvious implementation — a regular expression that wraps matches in <a> tags, fed to dangerouslySetInnerHTML — is the single most common way an app of this shape gets an XSS hole, because the same string then carries both the link AND any markup the author felt like including.

#### `lib/listen.ts`

Listening to a lesson: what to say, and in whose voice.

24 December 2026. About 7 in 10 Filipinos aged 10 to 64 both read and understand what they read (the 2024 national literacy survey), so a lesson that can only be read leaves people out.

A VOICE ON THE DEVICE OR NONE. Some of a browser's voices send the words away to be spoken. A lesson is the church's own writing, so those are never used, even when there is no other.

NOT ON ANDROID. There the browser calls every voice local, and the phone's own speech engine picks one that may be online. Nothing a page can ask tells the two apart, so the promise cannot be kept and the button is not offered.

#### `lib/live/analytics.ts`

What a church can actually measure about itself, for a Director on a Tuesday.

TWO QUESTIONS, AND THIS FILE ANSWERS BOTH LITERALLY.

1. Who is using it? Guides and Explorers, active and inactive, over a day, a week and a month. 2. Who is arriving, and who is leaving? New members by role over any grain from a day to a year, and the record of suspensions, refusals and removals beside it.

It replaced a generic "everything week by week" chart, which answered neither and made a Director derive both.

EVERY SOURCE IS SOMETHING THE READER MAY ALREADY SEE, with one deliberate exception. Arrivals and departures come from profiles and the discipline log under the caller's own policies. Activity comes from church_activity(), which is SECURITY DEFINER because it counts message senders — a Director may not read a message and never will, and this returns four integers per role, never a name and never a word of one. A count is not a conversation.

#### `lib/live/announce-plan.ts`

What to pop up, given what is waiting.

THE ASK.

It did not. The bell announced things that arrived WHILE somebody was already looking at the app, and deliberately said nothing on the first poll — which is the sign-in moment, because the bell only mounts inside the signed-in shell. So the one case that most needs a pop-up, arriving to find a safeguarding report waiting, was the one case that never got one.

The reason for that silence was real and is kept: opening the app after a quiet week fired ELEVEN separate pop-ups at once, and somebody buried like that switches alerts off and then hears about nothing ever again. But silence is not the fix for eleven. One is.

Kept out of the component so it can be run. The failure mode here is a counting mistake nobody sees until a real person is buried or ignored.

#### `lib/live/attachments.ts`

What may be attached to a conversation or a lesson, in one place.

THE SAME LIST LIVES IN THE DATABASE, and it is the one that decides: the `pairing-media` bucket carries an allow-list of mime types, and Storage refuses anything else no matter what this file says. See supabase/migrations/0048_a_study_sheet_is_a_word_document.sql, which is also where the reasoning for what is left out is written down.

So why have this at all? Because a file picker that will happily let somebody choose a file the server is about to refuse is a trap. The report was a Guide attaching a study sheet and getting "mime type application/vnd.openxml- formats-officedocument.wordprocessingml.document is not supported" back. Half of that was the missing type; the other half was being allowed to pick it.

KEEP THE TWO IN STEP. If you widen the bucket, widen this; a type here that the bucket refuses is the trap again, and a type in the bucket that is missing here is a file people cannot choose.

#### `lib/live/call-bus.ts`

"Call this person", from any screen, to the one host that runs calls (components/live/CallHost.tsx), and whether calls are on at all. The root layout reads this file, so it imports nothing beyond React: every page loads what the layout loads.

#### `lib/live/calls.ts`

Calls as the browser reaches them (docs/VIDEO-CALLS.md). Every rule is the database's; this asks and passes on its sentence when it says no. A database without the calls migration yet is not a fault: it just offers no calls.

#### `lib/live/cleared-meetings.ts`

Appointments a person has cleared from their own list, on this device.

ASKED FOR (7 October 2026).. A called-off or declined appointment stays on both people's lists until its time passes, so that both can see who said no (components/LiveMeetings.tsx). Once somebody has seen it, they can clear it from their own list.

Kept on this device, not in the database. Deleting the row would take the record away from the other person too, who may not have seen it yet; a list per person in the database would be a database change, not made here.

#### `lib/live/data.ts`

Data access for a church's real database.

Row-level security in the database decides what each caller may read or write; nothing here filters for access. This file runs in the browser, so it never imports a server key, never sets role, church_id, is_approved or is_head_executive on the caller's own profile, and never selects an Explorer's own journey_stage. Changing somebody's role is setMemberRole(), on somebody else's row; there is no setMyRole() here, and must never be.

#### `lib/live/emoji.ts`

Emoji, suggested while you type, rather than hunted for in a grid.

WHAT THIS IS. Type a colon and a couple of letters -- `:pra` -- and the matches appear above the box. Pick one and it replaces what you typed. The same pattern people already know from every tool that has it, and the reason it was asked for as part of typing rather than as a button.

WHY A COLON, AND NOT SUGGESTING ON ORDINARY WORDS. The obvious "smarter" version watches what somebody writes and offers an emoji for it -- type "pray" and be offered a folded-hands. That would be wrong HERE, and it is worth saying why rather than leaving it as a taste. This box is where somebody tells their Guide about an illness, a marriage in trouble, a bereavement. An app that pops a cheerful picture up beside those words has made a joke of them. A colon is a deliberate act: nothing is ever suggested to somebody who did not ask, in the middle of the hardest sentence they will write this year.

#### `lib/live/errors.ts`

What a person is told when something fails.

THE BUG THIS EXISTS FOR, on a Guide's own screen: two red boxes reading "permission denied for table pairings" and "permission denied for function blog_feed", under their name and their reminders. Nobody outside a database can act on either sentence, and both were saying the same ordinary thing — you are signed out — in the least useful words available.

This is the floor, not the fix. The reason those requests arrived as nobody is fixed in lib/supabase/client.ts. But a screen should never be able to print Postgres at somebody, whatever goes wrong upstream, so the translation lives here and every live screen goes through it.

WRITTEN ONCE. The same ternary was copied into thirty-three components, each with its own fallback and none of them translating anything. Thirty-three copies of a decision is thirty-three places to forget it.

#### `lib/live/feedback-sink.ts`

Feedback, sent to the church rather than kept on the phone.

THE BUG THIS EXISTS FOR:

Nothing was stuck. `setFeedbackSink` was never called, anywhere, so every message went to the DEFAULT sink in lib/backend/feedback.ts -- which saves to the sender's own browser and says so honestly on screen. There was no feedback table to be stuck in. Each message is still sitting in `hope-beacon.feedback.local` on the phone of whoever wrote it and has never crossed the network.

The default is right for the open-source build: a church cloning this has no server on the first run, and a demo that silently drops feedback teaches everybody that feedback is pointless. What was missing is this half -- the sink for a church that HAS a database.

#### `lib/live/giving.ts`

Members' gifts that keep a hub running.

WHAT IT IS. Each church pays its own Supabase bill (the owner's standard: Pro, $25 a month plus 12% GST) from members' gifts to its own treasury. The app shows how to give and how close the month is; it never moves money. Gifts go to the church's GCash or bank account, and a treasurer named by a Director records each one here. Every rule is the database's (supabase/migrations/20261026120000_a_hub_is_kept_running_by_gifts.sql): members see the goal and the month's total and never a gift or a giver; only treasurers see each gift.

OPTIONAL, AND OFF UNTIL A PROJECT SWITCHES IT ON (HUB_GIVING = 'on' in app_settings, 20261026200000_giving_is_a_choice). Switched off, or on a database without the update, there is simply no giving: the card is not drawn and the Settings folder not offered (lib/live/not-yet.ts).

#### `lib/live/keep-up.ts`

Reload a screen when the tables behind it change (Supabase Realtime).

Realtime applies the same row-level security as a SELECT, per subscriber, so events arrive only for rows the person could already read. Screens re-run their own load rather than patching rows, so they cannot drift from the real query.

#### `lib/live/kept.ts`

THE LAST COPY OF WHAT YOU READ, FOR WHEN THERE IS NO SIGNAL.

The owner, 16 October 2026. For the signed-in app the honest answer was that none of it was. Every screen asked the church's database as it opened, so a phone with no signal opened on "Could not load your account", in the church hall where the app is most needed.

So every READ the app makes is kept, on this device, as it arrives; with no signal, the same read is answered with the copy. What somebody saw is what they see again, and the pill at the top says Offline.

WHAT IS KEPT, AND WHAT NEVER IS: - plain reads of the database's tables (GET and HEAD, /rest/v1/); - reads through the database's functions, but only the ones the database itself declares STABLE, meaning they change nothing. READ_FUNCTIONS below is that list, and tests/the-app-works-with-no-signal.mjs checks it against the migrations, so a function that writes can never be answered from a copy. Answering a write from a copy would tell somebody their message was sent when it was not; - nothing else: no sign-in, no files, no writes. A write with no signal fails and says "That could not reach the church" (lib/live/errors.ts); - and nothing the church has since taken away: a read the database now refuses deletes its kept copy.

#### `lib/live/kind-from-url.ts`

What kind of thing is at this address.

WHY THIS EXISTS. The library's add form asks for a Kind, offers five, and defaults to "Link". The dropdown sits BELOW the address box, so somebody pasting a YouTube URL reaches the button before they reach the question. The field is therefore whatever the form defaulted to, on almost every row.

That was harmless while the kind was only a small icon. Then a filter was built on top of it -- chips reading "Video 2", "PDF 1" -- and a field nobody maintains became a control that LIES. On this church's shelf, two of the nine items filed as "link" are YouTube videos: tapping Video hides half the real videos, and the person doing the tapping has no way to tell.

The fix is not a better dropdown. It is to stop asking somebody to classify something the address already says plainly. This reads the URL and offers the answer as the DEFAULT; the dropdown stays, and a deliberate choice still wins. See the add form for how "deliberate" is decided.

#### `lib/live/last-online.ts`

"typing", "Online" and "Last online", in a conversation.

The database decides who may know (20261224120000_online_is_between_two_people): the other person in an active conversation, when both show theirs. One call says "I am here" and asks about them, so there is no second door to guard. It is asked for, not broadcast: a hidden or paused conversation goes quiet at the next question, and only the screen being looked at asks.

A database without the update answers nothing, and nothing is shown.

#### `lib/live/meeting-link.ts`

The way in to a meeting, whichever kind it is.

THE GAP: an online meeting had nowhere to put the link to join it. The app arranged the time and then left two people to send a Zoom address to each other in a message, which is the errand a shared card was meant to remove, and the one thing somebody is hunting for in the sixty seconds before a call.

The column was always meant to hold it. Migration 0009 documents `location` as "a place for in person, or a joining address for online" -- one field, on purpose, so nobody has to pick a category before typing where to meet. The write path in lib/live/data.ts then threw the value away whenever the meeting was online, so the half the schema described was never reachable.

Kept out of the component so it can be run rather than read. What counts as a safe link is a security question, and a security question deserves a test that executes the real function.

#### `lib/live/my-data.ts`

Everything this app holds about you, in one file you can take away.

THE RIGHT THIS ANSWERS. RA 10173 §16(c) gives a person the right to a copy of their own personal data; GDPR Art. 15 gives the same right and Art. 20 adds that it must arrive in a structured, machine-readable form somebody could carry to another service. Until now this app could not answer either, which docs/DATA-PROTECTION.md listed as the largest gap that was engineering's to close rather than a lawyer's.

THE PROPERTY THAT MAKES IT SAFE, and it is the whole design:

EVERY QUERY BELOW RUNS AS THE PERSON ASKING, THROUGH THE ORDINARY RULES.

There is no `security definer` function here and no service key. If the database would not let this person read a row on any other screen, it does not appear in their export either. An export built the other way — a privileged function assembling "everything about user X" — is one bug away from handing somebody else's conversation to whoever asks, and the bug would be invisible because the output looks the same.

#### `lib/live/not-yet.ts`

"Not on this database yet": telling a missing feature from a real failure.

The app and its database are updated separately. A push reaches the site in minutes; the database changes only when somebody runs the new migration. A church that updates the code first, a fork that pulls before running `supabase db push`, or a deployment whose owner has chosen not to run it yet, must keep a conversation that works -- the words, the photos, the live refresh -- with the newer things simply not offered until the database has them. Asked for on 1 October 2026, for replies, reactions and voice (supabase/migrations/20261001120000): the owner's own database stays exactly as it is, and the code goes out anyway.

So a read that fails because a table or column is not there is told apart from one that fails because the network dropped: the first switches a feature off quietly, the second is still an error somebody should see.

#### `lib/live/office-plans.ts`

The account's copy of a person's Sabbath programs and evangelistic meetings, in a church's own app (supabase/migrations/ 20261002150000_office_plans_follow_you.sql). Private to the owner by the table's own rules.

A DATABASE WITHOUT THE TABLE IS NOT AN ERROR. Until the migration runs, the tools work exactly as they did, on the device alone: load answers null and nothing is saved.

#### `lib/live/password.ts`

Choosing a password, and getting back in without one.

WHY THIS FILE. Until 26 October 2026 the reset link landed on the invitation page (/join?recovery=1), which said "This is the address your invitation was sent to" to somebody who had only forgotten a password, and "Forgot your password?" sent the e-mail straight from the sign-in page. The owner. So there are now two pages of their own:

/forgot-password type your address, get a link (sign-in only links here) /new-password the link lands here; choose the new password

and /join forwards any reset link it is handed to /new-password, so a reset e-mail already in somebody's inbox, or a project whose e-mail template still points at /join, keeps working.

#### `lib/live/photo-location.ts`

Does this photograph say where it was taken? Read from its bytes, before it is sent.

WHY THIS EXISTS. The privacy notice promises that "the location your camera recorded is removed" before a photo is stored, and shrink-image.ts keeps the promise by re-encoding through a canvas, which drops every tag. But it only re-encodes a photo worth shrinking -- over 400 KB -- and hands anything smaller back untouched, tags and all. A small photograph with coordinates in it (a cropped picture, one saved by an app that compresses but keeps EXIF) went to the server with the address of wherever it was taken. Found on 25 September 2026, while making Resources and study handouts take files, when the owner asked for the app's policy and security to be kept consistent.

So the question is asked of every JPEG, whatever its size: does it carry a GPS block, or an XMP packet naming GPS coordinates? If it does, it is re-encoded even when that makes it bigger. Privacy before bytes.

#### `lib/live/place-pin.ts`

A chosen place, written into an appointment so both people see the same spot.

Asked for on 26 September 2026. Securing it means the other person opens THE place that was chosen -- this branch, on this street -- and not whatever a map search guesses from the words.

NO NEW COLUMN. `meetings.location` has always held a place name and, when there is one, a link, and the card already draws exactly that: the words as the place, the link as its Open in Maps button (lib/live/meeting-link.ts). A chosen place is therefore written as its name and address followed by a map link to its exact coordinates. Every appointment made before this still reads the way it did, and so does one somebody types by hand.

Pure functions, so tests/place-search.mjs runs them rather than reads them.

#### `lib/live/push-devices.ts`

Where this device says how to reach it.

THE HALF OF PUSH THAT WAS NEVER WRITTEN. `subscribeToPush()` in lib/push.ts has always asked the browser for a subscription and always handed it back to a caller that dropped it on the floor. A subscription nobody keeps is a phone number written down and thrown away: the device is willing to be reached and there is no record anywhere of how.

So this keeps it, in the church's own database, behind owner-only policies. Everything a push needs is here and nothing else is: an endpoint, two encryption keys, and a label so somebody can recognise a device they no longer own. No location, no identifiers, nothing that says anything about the person beyond "one of their devices is willing to be told".

AND IT CAN BE UNDONE. Turning device alerts off does not hide a switch; it unsubscribes the browser AND removes the row, so the church has no way to reach a device that asked not to be reached. A setting that only stops the showing, while the sending carries on, is not the setting people think it is.

#### `lib/live/report-formats.ts`

Five renderers, one report. See lib/live/report.ts for the description.

NO NEW DEPENDENCIES, DELIBERATELY. This app runs on free tiers and ships to phones in a congregation; a spreadsheet library and a PDF library would be several hundred kilobytes downloaded by everybody so that a Director can save a file twice a year.

WHAT EACH FORMAT ACTUALLY IS, because the file extensions are doing work:

CSV plain text. Opens anywhere. No formatting, no second table, which is why the sheet format exists as well. .xls an HTML table. Excel, Google Sheets, Numbers and LibreOffice have all opened these for twenty years, and it keeps headings, several tables and the notes, which CSV cannot. .doc an HTML document. Word and Google Docs open it and it stays editable, which is the point: a church cuts it down and forwards it. PDF written by hand, byte by byte, in lib/pdf.ts. Fixed layout, nothing to install, nobody can accidentally edit the figures. print the browser's own dialog, which every phone and computer can already save as PDF and which lets somebody pick the paper.

#### `lib/live/report.ts`

The church report, described ONCE and rendered five ways.

WHY A DESCRIPTION RATHER THAN FIVE EXPORT FUNCTIONS. A church takes these numbers to a board meeting, and the CSV, the spreadsheet, the document and the PDF have to agree with the screen and with each other. Written five times they would agree on the day they were written; someone then adds a column to the CSV, and a year later the PDF a treasurer is holding says something the spreadsheet does not.

So the report is DATA. Each renderer walks the same structure and does nothing but formatting.

EVERY FORMAT CARRIES THE SAME EXPLANATION, and that is the point of putting the notes in the structure rather than on the screen. A spreadsheet with a column headed "Active" and no definition beside it is how somebody decides that eleven of nineteen Guides are not working. The word means "the app recorded them doing something", it does not mean visits, and that sentence has to travel with the number into whatever file it ends up in.

#### `lib/live/session-verdict.ts`

What a failed load means for somebody's session.

THE BUG: people were signed out after switching tabs or closing the browser.

Three things had to be wrong at once, and they were:

1. The question was asked of the ERROR MESSAGE. The old test was /jwt|expired|invalid|refresh token|not authenticated/ against whatever string came back, and `invalid` and `expired` are ordinary words. A routine database complaint like "invalid input syntax for type uuid" ended the session. So did every "JWT expired" that was really a phone whose radio had not come back yet: the refresh could not leave the device, the stale token went instead, and the server said the only thing it could say.

2. A WAKE-UP READ COULD MAKE THINGS WORSE. Coming back to the tab re-reads the profile. If that failed for any reason it threw away the profile already loaded and drew "Your account is not ready" over a Sign out button, which from where the person is standing is being logged out.

#### `lib/live/session.tsx`

*No header comment.*

#### `lib/live/shrink-image.ts`

Make a photo small enough to send, before it is sent.

WHY, IN NUMBERS FROM THE LIVE BUCKET. Fifteen of the sixteen files a real church had sent each other were photographs, averaging 2.3 MB and running to 4.4 MB, for 34 MB in total. One was a PDF, at two kilobytes. A phone camera produces four thousand pixels across; a conversation shows the result about three hundred pixels wide on a phone and never more than about eight hundred. Every one of those megabytes was paid for twice, once to store and once again on every single view, because a signed URL is fetched fresh each time and no cache in front of it will keep a private object.

Sixteen hundred pixels at quality 0.82 puts a typical phone photo between two and four hundred kilobytes, which nobody can tell apart on the screen it is read on. That is most of a nine-tenths saving on the only thing in this app that grows without anybody deciding it should.

#### `lib/live/storage-path.ts`

A stored file path, checked before it becomes part of a URL.

FOUND BY THE SECURITY REVIEW OF 1 OCTOBER 2026. To open a private file the app asks the file store to sign it, and the storage library builds that request as `<storage>/object/sign/<bucket>/<path>` with the path pasted in as it is, carrying the sign-in of whoever is LOOKING. The path comes from a database row, and some of those rows were written by somebody else: the other person in a conversation, a Guide who shared a resource, a member who attached evidence to a report. A path of `../../auth/v1/logout` turns "show me this picture" into "sign me out of every device".

The database now refuses that shape for conversation files (20261001120000_a_conversation_can_reply_react_and_speak). This is the same rule in the browser, for every bucket, and for rows written before it.

#### `lib/live/two-step.ts`

Two-step sign-in: a password, then a six-digit code from an authenticator app.

WHY IT EXISTS. A password can be guessed, reused from another site, or read over a shoulder. The review for the Data Protection Officer (13 October 2026) found that no leader used a second step and that the app had nowhere to set one up, and the owner asked for it to be built. Leaders can read a church's list of members, which is the information a stolen password would be used for.

HOW IT WORKS. The sign-in service does the cryptography; this file only asks it. A person adds an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password, Aegis and the like) by scanning a picture code, and confirms it by typing the six digits the app shows. From then on, a password alone gives a token marked `aal1`; the code turns it into `aal2`. The database refuses `aal1` for such a person before every request (supabase/migrations/20261013140000_a_second_step_once_set_up_is_required.sql), so this screen is the convenience and the database is the lock.

#### `lib/localMedia.ts`

On-device media storage. Files never leave the browser.

#### `lib/look-before-paint.ts`

THE CHOSEN LOOK IS ON THE PAGE BEFORE ANYTHING IS DRAWN.

Asked for on 3 October 2026.. The server cannot know what this device chose, because the choice lives in the browser's storage, so every page arrived as `data-ui-theme="classic"` and components/UiTheme.tsx corrected it once React had loaded, about a tenth of a second later. Measured in the sample church on a computer, that tenth of a second was a blank page, so with Desktop nobody saw it. A look that colours the whole page (a dark one) would flash Classic's light ground on every load, the sign-in page included.

So this runs first, as a script in <head> (components/LookBeforePaint.tsx): it reads the stored look and puts it on <html> before <body> exists, and a browser lays nothing out until <body> exists.

WHY <head> AND NOT THE TOP OF <body>, where it was until 6 October 2026. A page can arrive in parts, as it does over a slow network, and the browser draws the part it has while it waits for the rest. Once <body> has begun, that first frame can come before a script further down has run, so a look set in <body> could be a frame late: Classic first, the chosen look after. tests/e2e/the-first-paint.js caught it on GitHub now and then, one look in about every other run; sending the page in two parts, cut after the first script in <body>, made it happen every time (20 of 20 first frames in Classic, the look a quarter of a second later). In <head> it was 0 of 20.

#### `lib/meeting-day.ts`

When the next appointment is, in the words somebody would use for it, and the same hour a week on.

#### `lib/meeting-record.ts`

The appointment record: every appointment a Guide and Explorer ever made, and how it ended.

ASKED FOR ON 16 NOVEMBER 2026: both people should have a record of their appointments, so it is known what was called off, what was deleted and what actually took place.

NOTHING IS ERASED, which is why "deleted" is not a kind of its own here. Since 12 November an appointment is never removed from the database: what the app calls deleting or calling it off is the `cancelled` answer, recorded with who said it and when (answer_meeting), and a change of time is the old one called off with a note that starts "Moved to". "Clear from my list" tidies one person's upcoming list on one device and never touches this.

ONE PLACE DECIDES WHAT HAPPENED, for both halves of the app: the live screen (components/LiveMeetings.tsx) and the sample church (components/Meetings.tsx) pass their rows through `recordRow`, and tests/a-meeting-keeps-its-record.mjs holds the rules.

#### `lib/minor.ts`

Who is under 18, and who checked the letter.

DERIVED, NEVER STORED. The badge is computed from the birthday every time it is drawn. A stored "is a minor" flag is correct on the day somebody sets it and silently wrong from the morning of that person's eighteenth birthday, and nothing would ever announce that it had gone stale. A safeguarding mark that quietly becomes false is worse than none, because people trust it.

The database agrees: public.is_minor(date) is STABLE for the same reason, and cannot be a generated column because Postgres only allows IMMUTABLE functions there. Both sides compute; neither remembers.

#### `lib/mission-analysis.ts`

The analysis under the Mission pulse: the raw counts behind every chart, one row per journey, and the few correlations that a church can honestly read.

WHY THESE CORRELATIONS. Each one asks a question the research says matters, using only what the app already records about a journey (no names):

1. Waiting for a Guide vs progress. Follow-up speed is the strongest lead measure churches report: newcomers contacted within a day return far more than those contacted after a week. 2. Meetings held vs progress. Discipleship research finds frequency of meeting together tracks with growth (Lifeway; Baylor on small groups). 3. A Guide's number of journeys vs progress. Whether a Guide is carrying more people than they can walk with well. 4. Digital or in person vs progress. Whether one way is moving faster. 5. Journey age vs stage. A sanity check: older journeys should be further on. If this one is weak, the stages are not being updated.

#### `lib/mission-pulse.ts`

The church's mission pulse: the few numbers a Director or an Executive Director should look at first, worked out from records the app already keeps. Pure functions, no network, so both halves of the app (the tutorial's sample data and a live church) feed the same arithmetic.

ADDED ON 15 NOVEMBER 2026, after research into what leaders and IT administrators should watch (sources in docs/ANALYTICS.md):

LEAD AND LAG, NOT ONE OR THE OTHER. A mission scorecard used in Adventist divisions argues that baptism-style outcome counts are LAG measures: they arrive late and nobody can act on them. The numbers a leader can do something about this week are LEAD measures: who is waiting for a Guide, a request nobody answered, a journey that has not moved in a month. Church management systems say the same in plainer words (follow-up within a day keeps far more newcomers than follow-up within a week). So the pulse puts the things to act on first, and the outcomes beside them.

#### `lib/mode.ts`

Demo, or real, decided by whether a database is configured.

THIS IS THE HINGE OF THE WHOLE PROJECT. Clone the repo with nothing set up and it runs on sample data in the browser — that is what lets a church look at the thing before committing to anything. Set two environment variables and the same code talks to your own Supabase project, with your own people in it.

Deliberately NOT a build-time flag or a hand-set MODE variable. Somebody eventually sets MODE=live while forgetting the keys, and the app breaks in a way that reads like a bug rather than a missing step. Asking cannot get out of step with reality, because it IS reality.

Both variables are NEXT_PUBLIC_ because the browser makes the calls. The anon key is not a secret — see supabase/migrations/0001_core_schema.sql. What protects your congregation's data is row level security, not the obscurity of that string.

#### `lib/month-grid.ts`

The days of a month as a calendar draws them: whole weeks, Sunday first, so the Sabbath closes each one.

#### `lib/motion.ts`

Motion that needs JavaScript, in one place.

MOST MOTION IS CSS, and belongs there: a class in app/globals.css, switched off under prefers-reduced-motion further down the same file. This file is for the three things CSS cannot do on its own:

usePresence keep a panel on the screen long enough to be seen leaving. Closing is an unmount; without this a panel simply vanishes. fadeInAfter fade in whatever a sub-room menu just swapped in below it. The menu cannot know what each page draws under it, so it fades the elements that follow it, whatever they are. scrollMotion 'smooth' or 'auto' for scrollIntoView and scrollBy. A stylesheet's reduced-motion rule never reaches a scroll started from JavaScript, so it has to ask. settleIn bring a screen into place that has just replaced another without being remounted: the study room's shelf, a page, a whiteboard.

#### `lib/music/audio.ts`

The Music room's sound: one place that opens the audio clock, schedules ahead of it, and makes the two sounds the room needs, a click and a sung note. lib/music/metronome.ts and lib/music/score-player.ts both use it, so the scheduling is written once.

NOTHING IS DOWNLOADED. The click and the voice are made by oscillators on the phone, so the room works with no signal and sends nothing anywhere.

#### `lib/music/band.ts`

The Band (Play): four players who keep time, and ten bells to ring over them. Asked for on 22 December 2026, to be fun for somebody who plays nothing.

THE BELLS CANNOT BE WRONG. They are the five notes of the key's pentatonic scale, twice over, and every chord the band plays is built in the same key, so nothing a person rings can clash. Why this and not points or a contest: docs/MUSIC-RESEARCH.md.

A tune is where each bell was rung in four bars. No sound is recorded.

#### `lib/music/beat.ts`

The conductor's beat: when each click falls, which beat of the bar it is, and where the baton is between them. Pure functions, no browser, so tests/the-music-room.mjs runs them.

WHY THE CLICKS ARE SCHEDULED, NOT TIMED. A browser timer (setTimeout) can fire tens of milliseconds late whenever the phone is busy, and a metronome that wanders by that much is worse than none: a choir hears it at once. The Web Audio clock does not wander. So a cheap timer wakes every 25 ms and hands the audio clock every click due in the next tenth of a second, each at its exact time ("A tale of two clocks", web.dev/articles/audio-scheduling). `due` below is that hand-over, written so it can be tested.

#### `lib/music/choir.ts`

A hymn as a choir sings it: soprano, alto, tenor and bass.

A hymnal prints four voices on two staves and names none of them. Mostly the two on a staff share a stem, so to a reader of print they are one part that plays two notes. Nobody could hear their own line, and the lowest line was a few stray notes, which also made the key come out wrong. Where a piece is plainly written that way, it is taken apart here. Any other piece is left exactly as it was read.

#### `lib/music/computer-keys.ts`

A computer's keyboard as a piano's: the row A S D F G H J K L ; plays the white keys from C, the row above (W E, T Y U, O P) the black ones, and Z and X move down and up an octave. The same layout most music programs use.

Asked for on 15 October 2026. On a phone a note is tapped; on a computer it can be typed, without reaching for the mouse. Used by Sing the note and by Play.

The keys are read by where they sit (KeyboardEvent.code), not by the letter they print, so a French or German keyboard plays the same shape.

#### `lib/music/engrave.ts`

Drawing a MusicXML score as real sheet music, with OpenSheetMusicDisplay (BSD-3-Clause). Loaded the first time a sheet is drawn and never before: it is a download of its own that nobody else fetches.

It was looked at on 4 October 2026 and left out, for its 82 packages and for code built from strings, which the security policy forbids. Version 3 brings no install scripts and a dozen small packages, and its two such places are fallbacks for browsers older than this app supports (docs/MUSIC-RESEARCH.md). The policy is unchanged, and the walk tests/e2e/practice.js fails if the browser reports it broken.

It is only ever given a parsed document, never text: text could be taken for a web address and fetched.

#### `lib/music/explain.ts`

What a score says about itself, in words a choir can use: how fast and in what time, which key, where it is loud and where soft, how high and low each part goes and where its hardest leap is, the words it sings, and one or two sentences on the piece's character.

Asked for on 6 October 2026.. Everything here is read from the score's own markings, on the phone. The character sentence is put together from those markings (tempo, key, loud and soft), not from listening to the music or from any service: it says what the composer wrote, in plain words, and no more than that.

Pure: a Score in, an Explanation out. tests/the-music-room.mjs holds it.

#### `lib/music/games.ts`

The Learn folder's two games: what each asks, and whether the answer is right. Pure, with the dice handed in, so tests/practice.mjs plays them.

Neither has a clock or a life to lose. They end when the round does.

#### `lib/music/hymns.ts`

Twelve hymns to work towards, in the Music room's own short notation (lib/music/tunes.ts), four voices each where the setting has four.

From the Open Hymnal Project (openhymnal.org), which marks each of these scores, words, tune and setting, as public domain; the newest setting (Be Thou My Vision, Mark Hamilton Dewey, 2007) was released to the public domain by its arranger. Converted on 22 December 2026 from the project's ABC edition: first verse only, notes unchanged. tests/practice.mjs checks every voice of every one adds up, bar by bar.

#### `lib/music/key-sound.ts`

The sound of a key pressed on the screen's piano: starts under the finger, dies when it lifts. One audio clock, opened by the first press (a phone lets sound start only inside a tap) and closed when the screen is left.

#### `lib/music/lessons.ts`

The Learn folder's lessons: five short books, from finding middle C to playing a hymn. Each lesson teaches ONE thing, says it in a sentence or two, and is a few bars long, so it can be finished in a minute and done again.

Written for this app, or tunes so old nobody owns them. Every one is checked by tests/practice.mjs: each hand adds up, bar by bar.

#### `lib/music/metronome.ts`

The conductor's metronome: clicks on the audio clock, and where the baton is for the picture. lib/music/beat.ts holds the arithmetic; this holds the clock.

#### `lib/music/musicxml.ts`

Reading a MusicXML score into lines a choir can practise: each voice of each part, as notes on a timeline, with its lyrics and the tempo.

MusicXML is the score format every notation program exports. Only the partwise form is read, which is what they all write by default. What is read is what practising a part needs: pitches, lengths, voices, ties, the first verse's lyrics, the tempo; and, since 6 October 2026, what explaining the piece needs (lib/music/explain.ts): the key, the time, where each bar starts, the tempo's words, and the loud and soft markings. Slurs and the rest of the engraving are not read.

REPEATS ARE PLAYED ONCE, straight through. Following repeat signs, voltas and D.C. al Fine correctly is a project of its own; the room says so.

A SCORE IS SOMETHING SOMEBODY SENT YOU, so it is untrusted input: - it is parsed by the browser's own XML parser, which never fetches anything a file points at (no external entities, no DTDs loaded); - a file that declares its own entities is refused before parsing, the shape of the "billion laughs" attack; - the tree is walked with a hard ceiling on elements, notes, lines and length, so a hostile file can make the room say no, never hang it. Nothing here writes HTML: names and lyrics reach the screen as text.

#### `lib/music/notes.ts`

Notes, frequencies and cents: the arithmetic every tool in the Music room shares. Pure functions, no browser, so tests/the-music-room.mjs runs them.

Equal temperament, the tuning a piano, a keyboard and every tuner app assume: each semitone is the twelfth root of two, and A above middle C is the reference, 440 Hz unless a choir tunes to something else (some baroque groups use 415, some orchestras 442).

#### `lib/music/page-net-numbers.ts`

The page reader's numbers (lib/music/page-net.ts): made by training, not by hand. docs/MUSIC-RESEARCH.md says how, and on what.

#### `lib/music/page-net.ts`

The small network that marks the symbols in a strip of music (lib/music/page-read.ts cuts the strips). Plain arithmetic on arrays: about 53,000 numbers, no library, no WebAssembly, no graphics card.

Its shape: two steps that each halve the picture, then nine rounds that look a little farther each, then for every cell of four by four pixels and every kind of symbol, how sure it is that one stands there, and exactly where in the cell. The numbers are in lib/music/page-net-numbers.ts.

#### `lib/music/page-pdf.ts`

Photographed pages, put together as one PDF: each page a picture and nothing else. A scan is kept this way so that the room treats it like any other PDF: the same pages on the screen, the same line that follows the music. PDF is a text format; what is written here is the least of it that is valid.

#### `lib/music/page-read.ts`

Reading the notes on a picture of a page: a scan, or a photo made flat by lib/music/page-scan.ts. The answer is the same kind of ink a PDF gives (lib/music/pdf-ink.ts), so lib/music/pdf-score.ts turns it into notes with the rules it already has. Nothing leaves the phone.

HOW. 1. `findPageStaves` looks for five dark lines the same distance apart, and follows them across the page, so a page that is a little crooked or curled is still followed. 2. Each staff is cut out as a strip, straightened, ten pixels to a space. 3. A small network marks the middle of every symbol in the strip (lib/music/page-net.ts). It was taught on made-up music (docs/MUSIC-RESEARCH.md says how), and runs as ordinary arithmetic: no WebAssembly, no code from strings, no server. 4. `inkOf` puts what it marked back together as heads, stems and bars.

THE PICTURE IS UNTRUSTED, like the PDF: its size, its staves and its marks are capped, so a hostile picture can be refused but never hang the room.

#### `lib/music/page-scan.ts`

Turning a photo of a page of music into a clean page: straightened, cropped to the paper, and made black on white so it reads on a phone in a dim church.

HOW. The person drags four corners onto the corners of the paper (the room puts them where it sees the paper, or just inside the photo's edges). The four points define a perspective map from the flat page to the photo; every pixel of the clean page is looked up through it (`warp`). Then each pixel is compared with the average brightness around it (`clean`): ink is darker than the paper near it, whatever the lighting, so a shadow across the page does not turn into a black band the way a single threshold would.

Pure arithmetic on pixel arrays: no browser, no library, nothing sent anywhere. tests/the-music-room.mjs runs it.

#### `lib/music/page-worker.ts`

The page reader's own thread, so that the screen keeps moving while a page is read. It is given a picture as grey levels and answers with what it saw. It asks for nothing and sends nothing anywhere else.

#### `lib/music/pdf-fonts.ts`

The music fonts that are not SMuFL, said in SMuFL's codes, so that one reader (lib/music/pdf-score.ts) reads the page whichever program engraved it.

The Feta fonts, later called Emmentaler, give every symbol a name, the same names since 2005: "noteheads.s2" is a filled notehead, "rests.3" an eighth rest. The PDF carries the names, so nothing is guessed.

A font is only ever translated by its own name. A font this file does not know is left as it is: text stays text, and never becomes notes by accident.

#### `lib/music/pdf-ink.ts`

A music PDF's ink: every music symbol, every word, every straight line and every filled shape, with where it sits on the page. The first half of reading a PDF score on the phone; lib/music/pdf-score.ts turns the ink into notes.

Chosen by the owner on 6 October 2026, from four ways of turning a PDF into notes: "Read music PDFs on phone". The PDFs that notation programs export (those that use a SMuFL music font, and the ones lib/music/pdf-fonts.ts knows) are not pictures: each notehead, clef and rest is a character of the music font, at an exact place, and every staff line, stem and beam is drawn as a line or a shape. Reading those back is exact, needs no AI and nothing leaves the phone. A scan or a photo saved as a PDF has none of this, and is said so.

THE PDF IS UNTRUSTED. It is opened by Mozilla's pdf.js (Apache-2.0), in its worker, which runs under the site's own security policy: no code built from strings (pdf.js 6 has none left to build; tests/the-music-room.mjs reads its files to keep it so) and no WebAssembly (turned off below). Its fonts are never installed into the page and nothing is fetched. Pages, symbols and lines are capped, so a hostile file can make the room say no, never hang it.

#### `lib/music/pdf-read.ts`

Reading a music PDF on the phone: the one way into lib/music/pdf-ink.ts and lib/music/pdf-score.ts from a browser. lib/music/score-file.ts imports this module only when somebody opens a PDF, so pdf.js (Mozilla, Apache-2.0) and the reader are a separate download that nobody else ever fetches.

pdf.js reads the file in a worker. The build gives the worker its own file on this site, and the security policy allows workers from 'self'; nothing is fetched from anywhere else, and nothing about the PDF leaves the phone.

#### `lib/music/pdf-score.ts`

From a music PDF's ink (lib/music/pdf-ink.ts) to a Score the room can play and explain: staves, clefs, keys, times, notes, rhythms, voices, ties, words, loudness and tempo.

Chosen by the owner on 6 October 2026, after being told plainly that no reader of printed music is perfect, the paid ones included. This one reads the PDFs that notation programs export with a music font it knows (SMuFL, or one in lib/music/pdf-fonts.ts) or with its symbols drawn as outlines it knows: there, every symbol is at an exact place, so the reading is geometry, not guesswork. How well it does is measured, not assumed: tests/the-music-room.mjs reads PDFs engraved from scores whose notes are known, and counts what it gets right.

What it does not read yet, and says so: repeats (it plays straight through, as the MusicXML reader does), lyrics beyond the first verse, cross-staff notes, and older music fonts with a layout of their own. Grace notes are left out on purpose: they take no time of their own.

#### `lib/music/picture-read.ts`

Reading the notes on the pages of a PDF that is only pictures: a scan, or photos put together by lib/music/page-pdf.ts. Each page is drawn by pdf.js and read by lib/music/page-read.ts on a thread of its own, two at a time where the phone has room, so the screen never stops. Nothing leaves the phone. What was read is kept beside the piece (lib/music/pieces.ts), so a piece is read once.

#### `lib/music/pieces.ts`

The Music room's pieces, kept on this device: clean pages made by the scanner, and score files. A store of its own (IndexedDB "beacon-music"), apart from My Files, so a choir's pages do not fill somebody's media list and My Files stays exactly as it was. Nothing here is uploaded.

THE BYTES ARE STORED, NOT THE BLOB. WebKit will not put a Blob into IndexedDB at all, and says so with a null error: lib/localMedia.ts found that the hard way and tests/e2e/webkit-idb-probe.js proves it. This store first went out storing Blobs, and on Safari no score or page could be kept (the Safari walk of 4 October 2026). So: an ArrayBuffer and its type, put back together as a Blob on the way out.

#### `lib/music/pitch-tracker.ts`

From a stream of microphone windows to one steady, quick pitch: the part of the tuner between "pitchy found a frequency in these samples" and "this is the note to show".

Reworked on 6 October 2026, when the owner reported. The first tuner took the median of its last five readings, 30 ms apart, so a new note showed only once three of them agreed; it always listened over 85 ms, which only a bass's low notes need; and it threw away readings a breathy voice makes. This one, measured by tests/the-music-room.mjs on the same sounds:

- LISTENS OVER THE SHORTEST WINDOW THAT IS ENOUGH. A note above about 190 Hz (a tenor's G and up) is read from the newest 2048 samples; a lower one, or a doubtful one, from 4096. A window needs a few cycles of the note in it, and a low note's cycles are longer. - JUMPS TO A NEW NOTE AT ONCE, ONCE TWO READINGS AGREE. A reading more than half a semitone from the one shown is held back for one frame; if the next agrees, the display moves straight to it. One stray reading never moves it. - IGNORES OCTAVE SLIPS. The McLeod method can, on a single frame, land an octave off; a reading an octave from two that agree is dropped. - SMOOTHS ONLY WITHIN A NOTE, in cents, so the needle is steady on a held note without lagging behind a change of note. - HOLDS THE LAST NOTE FOR A MOMENT after the sound stops, so it can be read, then clears.

#### `lib/music/play.ts`

The Play folder's arithmetic: the keyboard's keys, the chords of a key, and the beat maker's grid. Pure functions, no browser, so tests/the-music-room.mjs runs them.

Asked for on 5 October 2026: a place, simple first and Advanced when wanted. Simple is a keyboard; Advanced adds chord buttons in any key and a beat maker.

#### `lib/music/practice-store.ts`

How practice has gone, kept on this phone and nowhere else: a best score, a last score and a count for each piece. A convenience: a phone that will not keep it (private browsing) still practises.

#### `lib/music/practice.ts`

Practising a piece: what is to be played, and how it went. Pure rules, no browser and no sound, so tests/practice.mjs plays whole pieces through them.

Two ways to practise, as a teacher would sit beside you:

LEARN waits. The next notes light up, and the music moves on only when every one of them has been played. No clock. PLAY keeps time. The music does not wait, and each note is judged when its moment has gone: right, missed, or not in the music.

A note may come from the keys on the screen, a computer's keyboard, or the microphone. The microphone hears one note at a time and cannot tell a man's voice from the octave above, so a heard note counts in any octave and is never marked wrong: only a pressed key can be.

#### `lib/music/score-file.ts`

Opening a score file somebody chose: the one way into lib/music/musicxml.ts from a browser. Checks the kind and size first, unzips a .mxl (lib/music/zip.ts), parses with the browser's own XML parser, and hands the tree to readScore. A PDF goes to lib/music/pdf-read.ts, loaded only then. Every refusal is a sentence a person can act on.

#### `lib/music/score-player.ts`

Playing a score's voices so a singer can learn theirs: every line at once, or one alone, or one louder than the rest, at any tempo, from any point. The notes are sung by the phone (lib/music/audio.ts), scheduled ahead on the audio clock the same way the metronome's clicks are.

#### `lib/music/sheet-map.ts`

Where the music is on the sheet: from a moment in the piece to a place on the page, and back. Pure arithmetic, no browser, so tests/practice.mjs runs it.

Two kinds of sheet give one map. A PDF's comes from reading its print (lib/music/pdf-score.ts, PdfPlaces); a MusicXML score's from the notation drawn for it (lib/music/engrave.ts). Everything that moves on the sheet, the line that follows the music and the marks on right and wrong notes, uses only this.

#### `lib/music/shelf.ts`

The "Try these" shelf in Pieces: real music in the public domain, from one page of a hymn to eleven pages of Handel, and two scans of old paper. They are files in public/music/, with their sources in CREDITS.txt there, opened by exactly the code that opens anybody's own file. Fetched when tapped, and not kept for use without signal until then: somebody on prepaid data does not pay for music they never opened (scripts/offline-files.mjs).

#### `lib/music/sideways.ts`

Turning the Music room on its side, or upright again, from a button, for a phone whose own rotation is locked. A browser allows it only full screen, or in the installed app; an iPhone does not allow it at all, and there the person turns the phone. The layout itself is only CSS (app/globals.css, THE ROOM ON ITS SIDE) and follows the phone however it was turned.

#### `lib/music/sing-the-note.ts`

Sing the note: the Tuner's practice. Tap a note, sing it, and this says whether you hit it: Perfect, Close, or Try again.

Asked for on 14 October 2026, then. Made simpler on 15 October 2026. So a note sung is graded in three (gradeOf, at the end): PERFECT within a tenth of a semitone, CLOSE within a quarter (as near as a choir needs), and anything further, or another note, is a try again that says what was sung. The run of five to ten notes, the voice parts and the two strictness settings went with that change.

WHAT IS JUDGED. Not the first thing heard. A singer scoops into a note, wobbles on it, and takes a moment to settle, so a sung note counts once it has been held for HOLD_MS. Its pitch is the middle (the median) of the tuner's own readings over that time, leaving out the first SETTLE_MS of the scoop: a vibrato's swings either side cancel, and one stray reading cannot move a median. A hit is that pitch within the tolerance of the note asked for, in the same octave: C3 is not C4, however well it is sung.

#### `lib/music/sparks.ts`

Motion that answers what somebody just played: a small note leaves a right key or a bell, and stars throw a handful when a piece is done.

WHY SO LITTLE OF IT (docs/MUSIC-RESEARCH.md, "Why things move"). Motion that answers a success makes people want to go on; the same motion turned up loud made them feel less able. So:

it answers the player a wrong key throws nothing, and nothing falls it is short under half a second, a last handful a little longer it stays off the music a note rises over the keys, never over the page it cannot be in the way nothing it draws can be pressed or is read out, and nothing already on the screen changes place

Somebody who has asked their device for less movement gets none of it.

#### `lib/music/strings.ts`

Tuning a stringed instrument: which string is sounding, which way to turn its peg, and when it may be ticked off. Pure arithmetic, no browser, so tests/the-music-room.mjs runs it.

#### `lib/music/timing.ts`

When a note was really played, and whether it was in time and in tune. Pure arithmetic, no browser, so tests/practice.mjs runs it.

A computer schedules a sound and the ear hears it later: a few thousandths of a second from a wire, a fifth of a second or more from a Bluetooth speaker. Somebody playing with what they HEAR was marked late for it. Two things put that right. The browser says how long its sound takes to come out, where it knows (soundDelay). What it does not know is learned from the player: when every note is late by the same amount, that is the speaker or the player's own steady feel, so the next notes are judged from there.

#### `lib/music/today.ts`

Today's mix: three short things, one after another, instead of one thing over and over. Something to wake the ear, something learnt before that has gone weakest, and something new. Why a mix: docs/MUSIC-RESEARCH.md.

It is worked out from the day and from what is already kept on this phone, so nothing new is kept about anybody and the mix is the same all day. There is no count of days in a row, on purpose: somebody who comes back after a month has lost nothing.

#### `lib/music/tuner.ts`

The tuner: listen through the microphone and say which note is sounding and how far off it is.

THE MICROPHONE, AND WHAT HAPPENS TO WHAT IT HEARS. It is opened only when somebody presses Start, and the browser asks them first. The sound is measured on the phone, a few thousand samples at a time, and thrown away: nothing is recorded, kept or sent anywhere. The microphone is released (the browser's recording light goes off) the moment they press Stop, leave the room, or the phone locks or switches apps.

THE PITCH is found by the McLeod pitch method ("A smarter way to find pitch", McLeod and Wyvill, 2005), through pitchy (MIT, github.com/ianprime0509/pitchy), on every frame. What to show from those readings (which window, when a note has changed, how steady to hold the needle) is lib/music/pitch-tracker.ts, reworked on 6 October 2026 to be quicker on a change of note and steadier on a held one.

#### `lib/music/tunes.ts`

A short way to write music down, and the MusicXML it stands for.

The lessons (lib/music/lessons.ts) and hymns (lib/music/hymns.ts) are kept in it: small enough to live in the app and work with no signal, and turned into an ordinary MusicXML score so they are drawn, played and practised by the same code as a file somebody opens.

C4:1 middle C for one quarter note (F#4 a sharp, Bb3 a flat) C4+E4+G4:2 a chord r:1 a rest C4:3~ tied to the next | a barline

Words: one syllable to a note, "-" joining on to the next, "*" for a note that carries the syllable before it on.

#### `lib/music/zip.ts`

Reading one file out of a zip: enough for a compressed MusicXML score (.mxl), which is a zip holding the score and a note saying where it is.

WHY NOT A LIBRARY. The usual one (JSZip) is 100 KB and does far more than this needs. Browsers can already inflate: DecompressionStream('deflate-raw') is in every current browser and in Node, so what is left is reading the zip's table of contents, which is a few dozen lines.

A ZIP IS SOMETHING SOMEBODY SENT YOU. The table of contents can lie about sizes, and a small file can inflate to gigabytes (a "zip bomb"). So: - only stored and deflated entries are read; encrypted, split and Zip64 archives are refused; - the table of contents may hold at most MAX_ENTRIES entries; - inflating stops the moment the output passes the size the entry declared or MAX_INFLATED, whichever is smaller, whatever the entry claims.

#### `lib/noise.ts`

Ambient sound, generated rather than downloaded.

WHY NOT AUDIO FILES. An hour of white noise is tens of megabytes. Serving it to a congregation would cost real egress every time somebody pressed play, on a project whose whole point is running for nothing, and it would not work on the bus. Generated noise is a few lines of arithmetic: no file, no bandwidth, no network, and it never ends because there is nothing to end.

WHAT WAS WRONG WITH IT, reported by the people using it: (a bug report) Three things were true at once, and each one is fixed below.

1. ALL THREE OPTIONS WERE NOISE, and one of them was raw white noise -- flat all the way up, which is the harshest thing a speaker can make and the sound most people mean when they say noise is unpleasant. It sat in the same undifferentiated list as the gentle ones, so somebody looking for something calming had a one-in-three chance of an ear full of hiss.

#### `lib/notification-prefs.ts`

*No header comment.*

#### `lib/offline-ready.ts`

*No header comment.*

#### `lib/one-thing.ts`

One thing I will do this week, told to the person you walk with, and an invitation to ask about it next time (docs/ONE-THING.md).

THE WORDS ASK TO BE ASKED. Being asked how it went helps people do what they meant to; being watched does the opposite. The difference is who chose it. So the person who made the promise invites the question, and a Guide makes one too.

NOTHING IS SENT AND NOTHING IS COUNTED. The words go in the message box, as a draft on this device, for their writer to change, send or delete.

#### `lib/online.ts`

*No header comment.*

#### `lib/open-bell.ts`

One way to say "open the notification panel", from anywhere on the screen.

The bell is drawn once, in the app header. Everything else that wants to send somebody to their notifications — the desk's "Unread notifications" row today, anything else tomorrow — is somewhere else in the tree entirely, with no parent in common but the shell.

The alternative was a `?bell=1` query parameter, and it does not work: the link points at the screen the person is already on, so Next.js changes the address without re-rendering anything, and `useSearchParams()` drags a Suspense boundary into every statically rendered page for the privilege. A window event costs nothing and cannot go stale in the URL afterwards.

#### `lib/open-calendar.ts`

One way to say "show me my calendar", from anywhere. The calendar is a card in the side panel (components/CalendarCard.tsx): on a phone or a pad the panel opens, on a computer the card is scrolled to. A window event, for the reasons in lib/open-bell.ts.

#### `lib/oversight.ts`

What this app is, and who looks after it: said the same way everywhere a person is asked to trust it.

The owner, 7 October 2026. And the law asks it in its own words: a person is told what is done with their information, by whom and why, before it is collected, and consent to sensitive personal information is specific and informed (RA 10173 sections 13 and 16; NPC Circular 2023-04). Membership of a church's discipleship app is a religious affiliation, which the Act counts as sensitive.

ONE SOURCE FOR THREE PLACES. The invitation e-mail (supabase/functions/invite/email.ts, which is deployed on its own and so carries its own copy), the sign-up page's permission box (components/live/DoorPages.tsx), and the sample church's welcome (components/ConsentNotice.tsx). tests/the-app-says-who-looks-after-it.mjs keeps the e-mail's copy saying the same thing.

#### `lib/page-turn.ts`

A sheet of paper being turned over, drawn on a canvas.

WHAT PAPER DOES. Held by the spine and pulled by an edge, a sheet lifts, rolls over a soft bend and lies down on the other side. The bend is a cylinder: the paper before it is flat, the paper on it goes round, and the paper past it is flat again, upside down. So for a point `s` past the line where the sheet leaves the page, with a bend of radius `r`:

s <= 0 it has not lifted: it stays at s 0 < s < πr it is on the bend: it is seen at r·sin(s / r) s >= πr it is lying back over: it is seen at πr − s

Everything here follows from that and from one more fact, that PAPER DOES NOT STRETCH: the point being held can never be farther from either end of the spine than it is on the flat page (`reach`), so the page cannot be torn out.

#### `lib/password-rules.ts`

The rules a new password is held to, the same on every screen that sets one: the invitation (/join), the reset link (/new-password) and Settings (/password). Pure: no browser and no database, so tests/a-new-password-has- its-own-page.mjs runs it as it ships. The sign-in service checks again and has the last word (lib/live/errors.ts says its refusals in words).

#### `lib/pdf-words.ts`

The words of a PDF: as paragraphs to read large, its table of contents, and where a word is. All of it from the file on this device (pdf.js already has the words); nothing is sent anywhere.

A PDF does not say where a paragraph is. It says "these letters, here". Lines are put together by their height on the page, and paragraphs by a gap larger than the usual one, a change of size, or a jump back up to a new column. That is a guess, and it is sometimes wrong for tables and verse, so the picture of the page stays one tap away (components/PdfReader.tsx).

#### `lib/pdf.ts`

A tiny, dependency-free PDF writer — just enough for the church report: text (Helvetica / Helvetica-Bold) and filled rectangles on one A4 page. PDF is a plain-text format; we build the objects and byte-accurate xref by hand and hand back a Blob. Keeping this in-house avoids adding a PDF library to a project that runs on free tiers.

#### `lib/pdfjs.ts`

pdf.js (Mozilla, Apache-2.0), loaded the first time somebody opens a PDF and never before. The worker is a file on this site (the policy allows workers from 'self'), so nothing is fetched from anywhere else and no part of a PDF leaves the phone. Shared by the Music room and the Library's reader.

#### `lib/plan-sharing.ts`

How an Office plan (a Sabbath program, evangelistic meetings) is posted for Explorers and taken down again, in a church's own app and in the sample church. One place, so the Office and This Sabbath behave the same.

#### `lib/plan-sync.ts`

Keeping the Office's own documents (Sabbath programs, evangelistic meetings) the same on every device the person signs in on, with the device always first.

THE RULE IS SMALL ON PURPOSE: each item carries `updated`, the moment it was last changed, and whichever copy is newer wins, on the device and in the account alike. A deletion is remembered as a mark with its own moment, so a device that was offline cannot bring back what was deleted elsewhere, and a later edit on that device can.

This file decides; it never asks the network. lib/use-plan-sync.ts runs it against the account's copy (lib/live/office-plans.ts), and tests/the-office-follows-you.mjs holds every case below.

#### `lib/player-lists.ts`

Playlists for the player, kept on the device.

A PLAYLIST IS NAMES AND IDS, NEVER TRACKS. The same reasoning as the library's own playlists: a track stored inside a playlist is a track stored twice, and the same piece in five playlists is five copies. Ids cost a few short strings, and localStorage is exactly the right size of place for a few kilobytes of ordering.

ON THE DEVICE, NOT IN THE CHURCH'S DATABASE. What somebody listens to while they read is nobody else's business, and a church database is a place other people can see. Nothing here is uploaded and nothing reaches a server.

#### `lib/player.tsx`

One media player, shared by every screen that shows it (the library page and the rail strip), provided from the root layout so it survives navigation.

There is one <video> element (it plays audio too), parked in a visually hidden but laid-out node; a full player adopts it into its stage and hands it back on unmount, so playback never stops. A detached or display:none element can be stopped by the browser.

The credit line comes from NEXT_PUBLIC_PLAYER_CREDIT; unset, nothing is drawn.

#### `lib/playlists.ts`

Playlists for the library player.

PORTED FROM OPEN MORBITAL, the founder's local-first music player, AGPL-3.0 upstream, and used here under the copyright holder's MIT grant. See NOTICES.md. The data model below is Morbital's `StoredPlaylist`; the code is written against this app's own storage rather than copied, because Morbital is Vite/zustand/dexie and this is Next.js.

WHY A PLAYLIST IS ONLY NAMES AND IDS. The media itself is already in IndexedDB (lib/localMedia.ts) and can be hundreds of megabytes a file. A playlist that stored tracks would store them AGAIN, so putting one song in five playlists would cost five copies of the song. Storing ids costs five short strings, and localStorage — which is small, synchronous and perfect for a few kilobytes of ordering — is exactly the right place for them.

Everything here is on the device. Nothing is uploaded, and a playlist cannot reach a church's database any more than the files it points at can.

#### `lib/pocket.ts`

The pocket: a person's own shortcuts to the web apps they already use.

ASKED FOR LIKE THIS.

WHY THE MARK IS DRAWN AND NOT FETCHED. "It automatically registers the logo" is the interesting half. The obvious way is to fetch each site's favicon, and it is the wrong way twice over. The app's CSP allows images from `'self'`, `data:` and `blob:` only, so every real favicon would need img-src widened to arbitrary origins -- and once it is, every tile on a person's desk quietly tells that company the person is here, each time the rail renders. A church member's screen should not report to Facebook that it exists.

So the mark is computed from the address instead: the services people actually paste are recognised by hostname and given their own colour and glyph, and anything unrecognised gets its first letter on a colour derived from the name. No request leaves the device, the CSP is untouched, and it still looks like the app it stands for. Swapping in real favicons later is a CSP decision, not a code one.

#### `lib/post-media.ts`

Photos and a short clip on a post, kept on the device.

ASKED FOR (7 October 2026), and then. The sample church has no server, so a post's photos and clip live in this browser, in a store of their own (not the music player's, which lists every file it holds), and a post refers to each by `device:<id>`.

THE SAME RULES AS A REAL CHURCH'S UPLOAD, so the sample teaches the real thing: a photo is shrunk to about 1600 pixels and loses its location before it is kept (lib/live/shrink-image.ts, the path every photo in the app takes); a clip is one per post, at most 50 MB and about a minute and a quarter.

#### `lib/progress-report-docx.ts`

The progress report as a Word document, for a Director's desk, a board meeting, or the Guide's own records.

The same hand-written Word file as the Sabbath program's (lib/sabbath-program-docx.ts says why it is written by hand and why the order of every element matters), with its styles: a title, the summary as a two-column table, where everybody is on the journey, each Explorer as a row, and the reader's own notes.

#### `lib/progress-report.ts`

The progress report: how the Explorers a Guide walks with, or a church's Explorers as a whole, are moving along the journey, for a month or a quarter.

ASKED FOR on 2 October 2026. In the Office, with the Reports subroom.

THE SHAPE IS THE ADVENTIST ONE. A Sabbath School class record is kept by the quarter (attendance, lesson study, visits, Bible studies), and a Bible worker's report by the month (Bible studies given, visits, decisions, baptisms, and a space to write what happened). So this report is for a month or a quarter, counts the same kinds of things in this app's own terms, and has a space for the Guide's own words:

Bible studies given -> meetings held (confirmed or done, already past) lessons studied -> lessons finished, from what was sent decisions -> Explorers who reached Call, "point of decision" sent out -> Explorers who reached Commission interests -> Explorers walked with, and the new ones

#### `lib/published-height.ts`

A bar says how tall it is, so the page can make room for it.

The header is sticky and the tab bar is fixed, so the page cannot see either of them. Each one publishes its height on <html> as a CSS variable (`--app-header`, `--tab-bar`), and globals.css spends it: the page's padding, where a scrolled-to control comes to rest, and what floats above the bar.

WHY THIS IS ONE HOOK, AND WHY IT MEASURES THE WAY IT DOES (4 October 2026). Three components did this, each with its own copy, and each measured with getBoundingClientRect() while React was still putting the new screen in place. That forces the browser to lay out the whole page there and then, in the middle of the update: about 60ms of every page change on a phone-speed processor, spent in the frame where the new screen slides in. Two of the copies also ran after EVERY update of the app's frame, not only when the bar changed size, because their effect had no dependency list.

#### `lib/pulse-alerts.ts`

Warnings and automations for the Executive Director and the Director.

WARNINGS are rules over the Mission pulse (lib/mission-pulse.ts) and its journey rows (lib/mission-analysis.ts). Each has a threshold a leader can change and a switch to turn it off. They are written to cut noise, the way operations teams write alerts: a percentage drop needs a minimum base before it fires, so one quiet week in a small church does not cry wolf.

AUTOMATIONS are things the app can actually do with the leader's own permissions, and nothing more: - a follow-up on the leader's own list (follow_ups is owner-only), - a counts-only message to the Guides' room, at most once a week, - a notification on this device, - a briefing to copy, share or email. Each one says exactly what it will do before it does it. "Ask first" is the default; "Automatic" runs when Analytics opens, and every automatic action is remembered so it never repeats inside its quiet period.

#### `lib/push.ts`

Notifications, both kinds, and the difference matters.

ON-DEVICE. The app raises a real system notification itself, from the page, about something the browser already knows. It has always worked and it can only ever reach somebody who has the app open in front of them.

BACKGROUND PUSH. The church's database sends to the device whether or not the app is running: a locked phone in a pocket lights up. This is the half that was missing, and "notifications do not work on all devices" was a fair description of an app that had only the first kind.

It is wired now: subscribeToPush() asks the browser, lib/live/push-devices.ts keeps the answer in `push_subscriptions`, a trigger on `notifications` calls the `notify` edge function, and the service worker's push handler -- which has been sitting ready this whole time -- raises the notification.

#### `lib/quest.ts`

*No header comment.*

#### `lib/reading-place.ts`

Where somebody is in each PDF they read, and the pages they marked. Kept on this device only, and gone when they sign out (lib/live/kept.ts): what a person is reading is theirs.

#### `lib/realtime.ts`

Real-time synchronisation — the fourth box in the architecture diagram.

WHAT THIS ACTUALLY DOES, STATED PLAINLY: it keeps every open window of this app on ONE DEVICE in step with each other, live. Open the missionary in one window and the seeker in another, send a message, and it appears in the other window immediately with no refresh. That is a genuinely useful thing — it is the clearest way to demonstrate a two-person conversation to a room — and it is honestly all a backendless app can do. Two different phones cannot sync through a server that does not exist.

So this file is deliberately two things at once:

1. A WORKING FEATURE for the demo, via BroadcastChannel. 2. A SEAM. Call setRealtimeTransport() with an adapter for your provider and every window on every device syncs instead, with nothing else in the app changing. That is the same shape as lib/backend/feedback.ts, and for the same reason: the app should not pick your provider for you.

#### `lib/release-notes.ts`

What's new: the release notes people actually read.

A version number tells you a build changed. It does not tell you what changed, which is the only part anyone cares about. This is the list, newest first, in plain language. No commit hashes, no internal names, nothing a person would have to be a developer to parse.

Add an entry at the TOP whenever a release goes out. `id` must be unique and must never be reused, because it is what the app remembers to work out which notes a person has already seen.

#### `lib/reset-link-handover.ts`

A reset link that lands on the wrong page is handed to the right one.

REPORTED 15 NOVEMBER 2026: a reset link opened the home page, not the page that chooses a new password. The link asks to land on /new-password, but Supabase honours that only if the exact address is on the project's allowed list; otherwise it falls back to the Site URL, the home page, carrying the same signed-in details in the address after the #. Nothing there knew what they were, so the person was left on the sign-in screen.

THIS RUNS IN <head>, BEFORE ANY OTHER SCRIPT, because the sign-in client reads and clears those details as soon as it starts. By the time a page component could look, they would be gone. It moves a recovery link to /new-password, untouched, and does nothing for any other address.

#### `lib/rich-text.ts`

The little bit of formatting people already write, actually shown.

WHY THIS EXISTS. It was reported with a photograph.

A study on the shelf read, on a real phone:

**Read:** Mark 2, verses 23 to 28. **To think about:** what would a day genuinely built for your good... **Where this comes from:** *The Desire of Ages* has a chapter...

Every asterisk on screen. The person writing those studies was formatting them the way anybody formats text in 2026, and the app was printing the marks instead of obeying them. The heading of each section -- the single thing that makes a study skimmable -- was the most damaged part, because it is the part that was marked up.

#### `lib/room-theme.ts`

*No header comment.*

#### `lib/sabbath-program-docx.ts`

A Sabbath program as a Word document (.docx), written in the browser.

ONE FILE FOR WORD AND FOR GOOGLE DOCS. The owner asked for. Google Docs opens a .docx as it is (upload it to Drive, or open it from the Google Docs app on a phone), and so do Pages and LibreOffice. A second format would be a second thing to keep right for nothing a person could tell apart.

WHAT IS IN IT, AND WHY IT IS THIS SMALL. A .docx is a zip of seven short XML parts, and the app already writes zips by hand for the study room's Obsidian export (zipVault in lib/study/obsidian.ts, checked against a real `unzip`), so that writer is used rather than a second one. Only what a program needs is written: a title, the date, the theme, one heading and one table per part of the day, and the announcements. Fonts are Georgia and Arial because Word, Google Docs, Pages and LibreOffice all have them or a metric twin; anything fancier is substituted by whichever program opens it, and then the layout moves.

#### `lib/sabbath-program-picture.ts`

A Sabbath program as a picture: for a group chat, a phone's gallery, or Canva.

WHY A PICTURE AS WELL AS THE WORD FILE. Most people a program is for will see it on a phone, in Messenger or Viber, and a Word file is the wrong thing to make somebody open there to find out when Sabbath School starts. A picture opens where it lands. It is also the most ordinary thing Canva's free plan takes as an upload, so a church that wants to design its bulletin can start from it (docs/SABBATH-PROGRAM-RESEARCH.md says why nothing here talks to Canva itself).

DRAWN ON THE DEVICE, so it works with no signal and in any language the phone has fonts for: the text is laid out on a canvas, not sent anywhere to be rendered. It is the congregation's copy: no private notes, ever.

Two passes over the same layout code, one to measure and one to draw, so the picture is exactly as tall as the program and nothing is cut off.

#### `lib/sabbath-program.ts`

A Sabbath program: the order of service for one Sabbath, made in the Office and downloaded as a Word file (lib/sabbath-program-docx.ts).

Kept on the device, under the signed-in account's id (so a shared office computer keeps each leader's list apart). Names typed into it leave the device only in a file the person downloads or shares.

#### `lib/save-media.ts`

Saving a file to this device, in ONE place.

WHY THIS IS A HOOK AND NOT COPIED CODE. The player's Vault now offers "Save music or video" in the right rail, and the Library page has offered "Upload files" all along. Written twice, those become two upload paths that drift — and the thing they would drift on is not cosmetic. This function carries a WebKit fix that took a live bug to find (see the `finally` below), plus the storage-quota request and the duration/resolution probe. A second copy would have quietly shipped without one of them.

So there is one path, and both buttons call it.

#### `lib/scroll-to-hash.ts`

Land on the thing that was linked to, not near it.

THE BUG THIS EXISTS FOR: .

A plain `#anchor` link works only if the target is in the document when the browser looks for it. In this app it usually is not. The card lives behind a tab that has not rendered, or behind data that has not loaded, so the browser finds nothing, gives up silently, and leaves the person at the top of a long page hunting for what they just pressed. Being sent to the right page and abandoned is the same as not being sent.

So this waits for the element instead of assuming it. It polls briefly, and gives up rather than looping forever, because a link to something that genuinely is not on this screen should fail quietly rather than hang.

#### `lib/share.ts`

Sharing via the device's own share sheet (Web Share API). The file goes straight from the user's device to whatever they pick — WhatsApp, Messenger, Telegram, or another device nearby (AirDrop / Nearby Share / Bluetooth). No server, no hosting: Beacon is a bridge. Falls back to copying a link where the Web Share API isn't available (most desktops).

#### `lib/site-visibility.ts`

Is this deployment allowed to appear in search results?

THE PROBLEM THIS SOLVES. Being findable was previously refused in three separate places — the `robots` metadata in app/layout.tsx, app/robots.ts, and the X-Robots-Tag header in next.config.mjs — each carrying a comment saying "change all three, or none". That instruction is correct and it is also the kind of instruction people follow twice out of three times. A half-change is the worst outcome available: a site that is indexed while everyone involved believes it is not, or a showcase nobody can find because one of the three was missed.

So it became one switch. Set BEACON_PUBLIC_SITE=1 and all three agree.

THE DEFAULT IS STILL NO, AND THAT IS DELIBERATE. This repository is meant to be forked and deployed by a church. Such a deployment holds real people's names and conversations, and a shared deep link that gets indexed is the cheapest possible leak. Being findable is opted into on purpose; it is never arrived at by forgetting something.

#### `lib/space.ts`

How full the church is, in words a Director can act on.

Supabase's free plan gives a church 500 MB of database and 1 GB of files, and a church that pays gets far more. Asked for on 18 November 2026: a church on the free plan must run well and know where it stands, and a church that pays must be told it is on the bigger allowance. The numbers come from public.church_space() (supabase/migrations/20261118120000), which only a church's leaders may call and which returns totals and nothing else.

Pure functions only, so tests/the-plan-sets-the-allowance.mjs can hold every sentence without a browser or a database.

#### `lib/starter-kit.ts`

*No header comment.*

#### `lib/study/bible.ts`

The Bible, beside the notes in the Study Room.

THE WORDS ARE IN THE APP. public/bible holds the King James Version as plain files, one a book, so reading asks no other company for anything and nobody outside learns what somebody reads. It is in the public domain (docs/BIBLE-TEXTS.md says where it comes from, and what another would have to pass). Nothing about what is read leaves the device, or is kept anywhere but on it.

A chapter is its verses in order: chapter[0] the words above verse 1 (a psalm's title), chapter[16] verse 16. In a verse "\n" starts a paragraph and "\t" a line of poetry. A verse this translation does not have is ''.

#### `lib/study/blob-source.ts`

Where a picture in a study room actually lives.

ASKED FOR. Images and attachments are part of AFFiNE, and until this file existed the room kept them in BlockSuite's `MemoryBlobSource` -- a Map in the tab. A photograph of somebody's Bible page survived until the tab closed and then came back as a broken block. The block was registered, which made it worse: the feature appeared to work.

SAME SHAPE AS THE DOCUMENT SOURCE, deliberately. Rows in the church's own database, owner-only, capped, gone when the account goes. A study room is one person's room and its pictures are one person's pictures.

THE KEY IS THE CONTENT'S OWN CHECKSUM -- BlockSuite hashes the bytes before it ever asks this to store them. Two copies of the same picture are one row, and a row never changes: a different picture is a different key. That is why there is no update path here and no update policy in the migration.

#### `lib/study/board-actions.ts`

The few things the room itself does on a whiteboard; AFFiNE does the rest.

WHAT AFFiNE DOES. Its tools are a dock along the bottom of the board, and a selected thing gets a bar floating over it: colour, style, Lock, and ⋯ More, with Frame and Group, Bring to Front / Forward, Send Backward / to Back, Copy, Duplicate and Delete. The room uses AFFiNE's own tools rather than drawing its own, so what somebody learns here is what AFFiNE itself does (28 October 2026.).

WHEN THEY SHOW. Since 28 October 2026 the board starts clean. components/study/StudyBoardTools.tsx decides when; this file answers the questions it has to ask: is anything under this point, what is selected, and is the Select tool the one in use (a double-tap with a pen is drawing).

WHAT THE ROOM DOES, from this file and components/study/StudyBoardTools.tsx: * Undo and Redo as two buttons beside the dock, because a phone has no Ctrl+Z; * a right-click, or a long press with a finger, on a thing opens AFFiNE's ⋯ menu for it; on empty board, a short menu for the board itself; * the card with the page's own writing is LOCKED on the board. AFFiNE's Delete would take the page's writing with it (tried on 28 October 2026: the page came back empty), so it cannot be moved or deleted until somebody chooses Unlock. The writing is changed on Write.

#### `lib/study/board-connections.ts`

A note on the whiteboard connects on all four sides, like a shape does.

ASKED FOR (8 November 2026).

What AFFiNE did: a selected SHAPE had an arrow on each of its four sides; a tap made a new shape there, joined by a line, and a drag drew a line to anything. A selected NOTE had a "+" on its left and right only, and a tap on one made a new note beside it with NO line between them. So one board had two meanings for the same kind of button, and a note could not be joined above or below by a tap at all.

The convention people already know from canvas apps: every card can be joined from any of its four edges. A dot on the edge; drag it to another card to join them; let go on empty board to make a new card at the end. That is what a note does here now:

#### `lib/study/book-notes.ts`

What somebody writes about a book they are reading, put on a page of their own in their Study Room: one page for each book, made the first time there is something to keep, and never before.

#### `lib/study/cover.ts`

Cover my notes: the headings stay, the writing under them is covered, and somebody says each part before looking.

The oldest way to study from an exercise book, a hand over the page, and one of the few that testing has borne out (docs/STUDY-RESEARCH.md). It works on any page, needs nothing prepared, and changes nothing that was written: a covered line is an attribute on what is drawn, never on the page itself.

#### `lib/study/doc-source.ts`

Where an Explorer's study documents are kept: the church's own database.

WHY THIS FILE IS THE WHOLE INTEGRATION. AFFiNE's editor is MIT and its server is not -- packages/backend is Enterprise Edition, production use only under a paid subscription -- so the editor had to arrive without the place it keeps documents. Reading the published packages turned up the seam that makes this tractable: BlockSuite's `DocEngine` talks to a `DocSource`, and a DocSource is three methods. Everything else about persistence is theirs.

So this is not a reimplementation of AFFiNE's backend. It is the adapter that points their engine at `study_docs`, a table the church owns, behind owner-only policies that were verified against the live database.

A SNAPSHOT, NOT A LOG. Their IndexedDB source keeps an array of updates and merges it when it grows. A row per document holding one merged state is the better shape here for one reason: this is a 500 MB free tier shared by a whole congregation, and an append-only log with no compaction job is how a study room quietly eats a church's database.

#### `lib/study/effects.ts`

Everything the editor has to have loaded before it can draw anything.

THREE SIDE EFFECTS AND NO EXPORTS, which is why it is a file of its own: it is imported with `await import(...)` when somebody opens a page, so that opening the ROOM does not pay for it. See lib/study/view-extensions.ts.

The first import has no bindings on purpose. It registers roughly a hundred custom elements as a side effect, and it is the whole reason paragraphs, lists, tables, databases and the canvas exist. Without it the editor renders nothing and reports no error.

THE EDITOR SHIPS NO COLOURS OF ITS OWN. Every BlockSuite stylesheet is written against `var(--affine-text-primary-color)` and about two hundred siblings, and nothing in the package defines them -- AFFiNE's own app does, in the theme package. Without it every one of those variables resolves to nothing and each rule silently falls back to whatever it inherits.

#### `lib/study/extensions.ts`

What a study room is made of: everything AFFiNE has.

ASKED FOR, WITH FOUR SCREENSHOTS OF AFFiNE'S OWN APP AND A LINK TO THEIR REPOSITORY:

The answer to the question is: not properly, and this file was the evidence. It used to name nine blocks by hand and leave out roughly thirty, and the reasoning for each omission was sound on its own terms and wrong as a whole. A hand-picked list is a running argument with a person who has said three times what they want.

SO THE LIST IS AFFiNE'S OWN. `getInternalStoreExtensions()` and `getInternalViewExtensions()` are the exact sets AFFiNE ships to its own users, and taking them whole is what makes the room's features the same features rather than a subset somebody has to discover the edges of. What arrives with them, none of which this room had:

#### `lib/study/from-memory.ts`

Words to say from memory, with more of them left out at each step.

Apart from lib/study/bible.ts on purpose: Review uses it, and Review is part of the room, while what reads the Bible arrives only when the Bible is opened (tests/the-bible-beside-the-notes.mjs).

#### `lib/study/getting-started.ts`

The page that shows somebody what the room can do, by being made of it.

ASKED FOR, WITH A SCREENSHOT OF AFFiNE'S OWN "Getting Started" DOCUMENT:

WHY A PAGE AND NOT A HELP SCREEN. docs/STUDY-ROOM.md exists and is thorough and almost nobody will read it, because it is somewhere else. AFFiNE's answer is the right one: the tutorial IS a document in the workspace, made of the blocks it is describing, so the first thing a person does is tick a box in a real to-do list and the feature has taught itself.

GIVEN ONCE, NEVER PUT BACK. The same rule as the Faithlife tile in the pocket, and for the same reason: a page the app restores is not a default, it is a nag. Somebody who reads it and deletes it has said what they want. The room records that it has been given its guide, so the answer does not depend on the page still being there.

#### `lib/study/guided-page.ts`

A guided study's page: the four answers, each under its own heading, in the room's ordinary blocks. The heading is how an answer is found again, so a person may write more on the page, move things, or change an answer there.

#### `lib/study/guided.ts`

Guided study: seven people who met Jesus, one meeting at a time.

24 December 2026. A page of headings leaves a new reader alone with it. Here the passage is read aloud by a person, then four short questions, one to a screen: look, say it in your own words with the passage put away, choose one thing to do, and write a question for whoever walks with you. The answers become an ordinary page of the reader's own.

A PERSON'S VOICE, NEVER A MACHINE'S. Scripture does not change, so one good reading serves everybody: no voice is made on the device and no words are sent away to be spoken. One man read the whole King James Version and gave it away (public/bible/aloud/CREDITS.txt).

NOTHING IS MARKED. No score, no right answer, no count of days, and nobody else is told that a study was begun.

#### `lib/study/local-names.ts`

The names of the study rooms kept on this device, and how to delete them all.

Its own file, with no imports, because lib/live/kept.ts calls it at sign-out from every screen in the app, and the study room's own sources bring the editor's libraries with them (lib/study/local-source.ts).

#### `lib/study/local-source.ts`

The study room's copy on this device.

THE BUG THIS EXISTS FOR. The room used to keep nothing on the device: every page came from the church's database, one request at a time, on every visit. So writing done without a signal was held only in the tab, and lost when the tab closed; a room could not be opened at all without a connection; and a room of forty pages took longer than its eight-second wait to arrive, after which opening a page that had not arrived said "Your study room did not answer" about a room that was simply still loading.

THE SHAPE AFFiNE ITSELF USES. BlockSuite's sync engine has one MAIN source and any number of SHADOW sources. The main one is loaded first and decides when the room is ready; the shadows are kept in step behind it, both ways. So this is the main source, and the church's database is the shadow: the room opens from the device at once, works with no signal, and everything written reaches the database whenever there is a connection, in either order.

#### `lib/study/memory-source.ts`

Where the tutorial's study room keeps its pages: nowhere.

WHY THE TUTORIAL NEEDS ITS OWN. The real study room writes to `study_docs` through SupabaseDocSource, which needs a signed-in person and their own row. The tutorial has neither: it runs on sample data with no session at all, and `db()` throws there rather than returning a client. So somebody walking through the demo would meet the one room that errors instead of opening.

AND WHY IT FORGETS ON PURPOSE. The obvious alternative is IndexedDB, which BlockSuite already ships a source for, and it would make the demo feel more real by remembering what somebody typed. It would also leave a database on the machine of a person who was only looking -- and this project has a check, tutorial-leaves-nothing-behind, for exactly that habit. A walkthrough should not install anything.

#### `lib/study/obsidian.ts`

The study room as an Obsidian vault, and back again.

WHY THIS EXISTS, AND IT IS THE SAME ARGUMENT AS components/LiveExport.tsx: what somebody writes in this room is theirs. A member who leaves the church, or a Guide who prefers to prepare a study on a laptop in an app they already trust, should be able to take their pages with them and bring them back. A room you can only read inside one website is a room somebody is renting.

OBSIDIAN RATHER THAN "MARKDOWN" IN GENERAL, because the conventions are what make the files useful rather than merely readable. This room already has the four things Obsidian has, arrived at independently:

a tag -> `tags:` in YAML front matter, which Obsidian reads natively a folder -> a folder the journal -> a daily note, named for its date a linked page-> [[wikilinks]]

#### `lib/study/page-to-lesson.ts`

A Study Room page as the words of a lesson (lib/lesson-to-study.ts carries it).

In the few marks a lesson knows: **bold**, *slanted*, and a dash for a point. Pictures and tables have no place in a lesson's words, so they stay behind and the count is given back, for the writer to be told rather than surprised.

#### `lib/study/review.ts`

Review: what somebody wants to remember, brought back a few days later.

WHY (23 December 2026). The room was good at writing things down and did nothing to help anybody keep them. Of the ways to study that have been tested, two stand above the rest: trying to remember before looking, and doing it again after some days (docs/STUDY-RESEARCH.md). So a verse or a question is put away here and comes back after 1, 3, 7, 14, 30, 60 and 120 days.

NO SCORES, NO STREAKS, NOTHING OVERDUE. A person who was away for a month finds a few cards ready and no word about the month. At most TODAY_MAX are brought out at once, and the rest wait.

A CARD IS THE PERSON'S OWN, like a page: it is kept in the room's own document (lib/study/workspace.ts), so it syncs, works with no signal and is covered by the same owner-only rules. Nobody else can see one.

#### `lib/study/shelf.ts`

What the study room knows about each page beyond its writing: BlockSuite's DocMeta (title, tags, dates, favourite) plus a stored preview line and a trash date. They live in the workspace document, so they sync with it.

#### `lib/study/templates.ts`

Templates: a new page already laid out, for school, office, church and staff.

ASKED FOR on 28 October 2026. Simple and Advanced were made the same room and Advanced was given what other apps offer people who plan and run things: office tools for teaching, the office and staff. The owner chose all four groups below.

WHY TEMPLATES. A teacher, a secretary or a ministry leader writes the same few pages again and again: who came, what was decided, who serves on which Sabbath. A template saves them laying it out each time. The room already has the blocks those pages are made of (headings, to-dos, lists, tables), so a template is only those blocks, put in place: nothing new to learn, and every line can be changed or deleted like any other.

OUR OWN WORDS. Every heading and line below was written for this church app, not copied from another product's gallery (28 October 2026.).

#### `lib/study/use-reading.ts`

A recording of a passage, played in a page: which verse is being read, its pace, and a way to begin anywhere. The Study Room's guided study and ten minutes at home both listen through this.

FETCHED ONLY WHEN PLAY IS PRESSED, and kept on the device once heard.

#### `lib/study/vault-io.ts`

Turning a page into Markdown, and Markdown into a page.

THE HALF THAT NEEDS A LIVE EDITOR. lib/study/obsidian.ts decides what a file is called, what its front matter says and how a folder of them becomes a zip -- all of it testable in Node. This is the other half: blocks in, blocks out, which only BlockSuite can do and only with a store in front of it.

AFFiNE'S OWN ADAPTERS, NOT A CONVERTER OF OURS. Every block package in @blocksuite ships `src/adapters/markdown.ts`, and the factory that assembles them is what AFFiNE's own import and export panel uses. Writing a second converter here would start correct for paragraphs and headings and then quietly fall behind on tables, callouts, code fences and footnotes -- the blocks somebody would most notice losing.

#### `lib/study/view-extensions.ts`

How a study page is drawn, kept apart from what a study page IS.

WHY THIS IS A SEPARATE FILE FROM extensions.ts, and it is the only reason: the browser must be able to open the room without downloading it.

Taking AFFiNE's whole feature set is most of a megabyte of JavaScript, gzipped -- the canvas, the databases, the embeds, the highlighter's WebAssembly. That is the right price for an editor and the wrong price for a LIST OF PAGES, which is the first thing anybody sees and which needs none of it. Before this split, opening the room downloaded the entire editor before it could draw a single page title, on a phone, on Philippine mobile data, and the room was reported as broken when it was only loading.

So: the store side (what a page may contain, the schema) is small and loads with the room. This file and `effects.ts` are imported with `await import(...)` at the moment somebody opens a page, which is the moment they are asking for an editor. See components/study/StudyRoomEditor.tsx.

#### `lib/study/workspace.ts`

The Explorer's study room, as a workspace the church owns.

WHY THIS IS OURS AND NOT THEIRS. BlockSuite ships exactly one implementation of each of `Workspace`, `Doc` and `WorkspaceMeta`, and all three are in `@blocksuite/store/test`, carrying this note:

@internal Test only Do not use this in production

It is a church's discipleship app; shipping something to members that its own authors mark "do not use in production" is not a thing to do quietly. So the three classes here implement those interfaces over BlockSuite's PUBLIC pieces -- DocEngine, BlobEngine, AwarenessStore, StoreContainer, createYProxy -- which are exported for exactly this purpose.

The structure follows their test implementation closely, because it is the reference for how these interfaces fit together and inventing a different shape would be guessing at Yjs subdoc semantics. BlockSuite is MIT; the notice is in NOTICES.md.

#### `lib/supabase/client.ts`

The browser's connection to your database, or null when there is none.

RETURNS NULL RATHER THAN THROWING, and that is the whole point. A client that throws when the keys are absent means the app cannot start without a database, which would quietly kill the promise that you can clone this and look at it. Every caller checks for null and falls back to the sample data.

tests/no-backend.js enforces this: a bare `process.env.X!` or a throw on a missing key fails the build.

#### `lib/supabase/session-recheck.ts`

When a refused data request should make this device ask about its session.

Since 29 September 2026 the database refuses a request whose session has been ended -- "Sign out everywhere else", a password chosen, an invitation's week running out -- with HTTP 401, instead of honouring the pass the device already held for up to an hour (supabase/migrations/20260929130000_an_ended_ session_ends_at_once.sql).

A 401 is not proof that the session is over, and this app never decides that from a request's answer (lib/supabase/client.ts, refreshBrowserSession). It asks the one server that knows, by spending the refresh token: refused means the session is over and the device shows the front door; accepted means it carries on with a fresh token.

AT MOST ONCE A MINUTE, so a request that keeps answering 401 for any other reason can never become a stream of refreshes.

#### `lib/tab-bar.ts`

The bar along the bottom of a phone or a pad: Menu, People, My Files.

Asked for with a sketch and a screenshot of a messaging app's menu:

Kept pure, with no React and no database, so the two questions that decide what the bar does can be tested in Node: where each tab goes for a given role, and which tab is lit on a given screen. Both shells (the sample one and the live one) and My Files, which runs outside either shell, draw the same bar from these.

#### `lib/talk/call-engine.ts`

The phone-to-phone half of a call. Each phone gathers every route before it sends its offer or answer, so a call needs exactly one of each through the database. Knows nothing about the database; lib/live/calls.ts carries them.

#### `lib/talk/expression.ts`

Saying it your own way in a conversation: emoji you can pick, stickers, a message sent with an effect, and a look for your side of the chat.

ASKED FOR ON 14 NOVEMBER 2026: the chat read as plain beside the apps young adults already use, and people wanted to express themselves in it.

EVERYTHING HERE IS OURS AND STAYS ON OUR SIDE. No sticker or GIF service is called: those send what somebody searched for to another company, and what comes back is not chosen with children in mind. The stickers are words and emoji drawn by the app; the emoji are the ones every phone already has.

A STICKER IS A MESSAGE WHOSE WORDS SAY WHAT IT IS. It travels as ordinary text, "[sticker: Praying for you]", so a notification, a report copied for safeguarding, a search and an older copy of the app all show something a person can read. Only a known label is drawn as a sticker.

#### `lib/talk/reactions.ts`

The reactions: six in the row, and more behind "More".

A SHORT ROW FIRST. Every messaging app people already use offers a short row of reactions before anything else, and a short row is what makes reacting one tap. The six in REACTIONS are that row, unchanged since 1 October 2026.

🙏 FIRST, ON PURPOSE. This is a church's app, and "I'm praying for you" is the reaction a Guide and an Explorer reach for most.

MORE, BUT STILL A LIST. Asked for on 14 November 2026: people wanted to react in their own way. MORE_REACTIONS widens the choice without making the database column free text, which is a column nobody can promise anything about. Every entry is a plain emoji that every phone draws, with nothing a church would be embarrassed to see on a child's screen.

#### `lib/talk/thread.ts`

How a conversation is laid out in time: days, runs, and the clock.

Pure functions, shared by both halves of the app through components/talk/ChatView.tsx. Moved here from components/live/shared.tsx on 1 October 2026, when the sample app's chat started drawing the same thread.

#### `lib/talk/voice.ts`

Recording a voice message, in the browser, with nothing to install.

ASKED FOR ON 1 OCTOBER 2026, among the things people expect from a chat app: "Voice messages". For somebody who finds typing slow -- an older member, or anybody explaining something that matters -- speaking is the easier way to say it, and it is how a great many people message every day.

TAP TO START, THEN CANCEL OR SEND. Not hold-to-talk: holding a button down for a minute is hard on an older hand, and a slip of the thumb sends something half-said. Two clear buttons are slower by one tap and never send by accident.

THE MICROPHONE IS ASKED FOR ON THE TAP, NEVER BEFORE, and released the moment recording stops or is cancelled, so the phone's "microphone in use" light goes off when it should. next.config.mjs allows the microphone for this site only (Permissions-Policy: microphone=(self)); camera and location stay off.

#### `lib/talk/whereabouts.ts`

The line under a name in a conversation: typing, Online, or when they were last here. Said the same way in the live app and the tutorial.

#### `lib/talk-open.ts`

Open the chat bubble, at one conversation or at the list, from anywhere.

WHY AN EVENT. The bubble is drawn once, by the shell, and the buttons that open it live on pages the shell knows nothing about: the Message button on a Guide's page for one Explorer, the one on an Explorer's home. A prop would have to be threaded through every page in between; a context would tie the sample half and the live half to one provider. A window event is the same shape on both halves, and it is already how the tutorial is told things (lib/quest.ts, emitQuest).

Asked for on 30 September 2026. The conversation lives in the bubble now, so a page that is about one person says "Message" and opens it there.

#### `lib/text-sizes.ts`

The four text sizes, shared by Settings (components/ReadingSettings.tsx) and the room drawer (components/RoomRails.tsx). Kept here, apart from either screen, so the drawer on every page does not carry the whole Settings card.

0.9 to 1.3 against an 18px base is 16px to 23px -- a real change for somebody who needs it, and still laid out rather than zoomed, because the root font size is what every `rem` in the app is measured against.

#### `lib/trusted-types.ts`

Trusted Types: the browser refuses to turn a string into HTML or a script address unless this policy says it may.

WHY (9 November 2026). Most attacks on a web app that get past the server end the same way: a string an attacker chose is written into the page as HTML (`innerHTML`) or used as the address of a script, and the browser runs it. Trusted Types makes the browser check every such write against a policy. This is the page's one policy, the `default`, and it approves almost nothing:

* HTML: only React's own empty `<script></script>`, which it uses to make a script element, and the exact text of an inline script or style the server already sent in this page (React writes those again as the page wakes up; Next.js's own not-found page does the same with its style). Writing what is already there gives an attacker nothing. * a script address: only this site's own code (`/_next/static/`) and its offline helper (`/sw.js`). No other origin, no data: or blob: URL. * a script from a string: never.

#### `lib/turn-first.ts`

Who a Guide could turn to first today, and why, in one plain line.

A REASON, NEVER A SCORE (23 December 2026). Somebody walking with five people opens the app with ten minutes to spare. The list was in the order they were paired, so the person who wrote last night could be at the bottom.

ONLY WHAT IS WAITING ON THE GUIDE moves anybody up: something an Explorer asked, or something the two of them agreed. How often a person opens the app is not here and never decides anything. ONE REASON EACH, in a fixed order that anybody can read below. No number, no colour for "at risk", nothing kept, and nobody else sees it. SILENCE BETWEEN THE TWO OF THEM comes last (24 December 2026). In a survey of 925 people who had left the church, four in ten said nobody contacted them (docs/STAYING-IN-TOUCH.md). So a Guide is told when nothing has passed between them here. It counts what BOTH did, never what one person opened, and says "here", because they may well have met or phoned. NOTHING TO SAY IS SAID BY SAYING NOTHING. The rest stay in their own order.

#### `lib/tutorial.tsx`

THE TUTORIAL IS NOT PART OF THE LIVE APP. This file is what keeps that true.

There are two separate things in this repository and they share nothing but the screens they are drawn on:

THE LIVE APP real people, real database, invitation only. Every row it shows came from Postgres and passed a security policy. THE TUTORIAL sample people invented in the browser. No database, no account, no network. Works on a plane. Nothing typed into it is ever sent anywhere.

A visitor must be able to try the second one WITHOUT touching the first — that is the whole point of having it. Before this file existed there was no way to: lib/mode.ts decides live-or-demo from whether Supabase keys are present at build time, so on a deployed church app IS_LIVE was permanently true and the tutorial, though compiled into the bundle, was unreachable. The front door offered "Sign in" and "I have an invitation" and nothing else, so somebody evaluating the app had no way in at all.

#### `lib/types.ts`

The shape of everything the app stores. The sample church keeps to these exactly, so the screens do not care where the data comes from.

#### `lib/ui-themes.ts`

The app's looks, chosen in Settings, General, Look.

ASKED FOR on 3 October 2026.

CLASSIC IS THE APP AS IT IS. It has no stylesheet of its own and it never will: it is what every component already draws, so choosing it changes nothing and nothing has to be maintained to keep it. The page always carries which look is chosen, as data-ui-theme on <html>, and Classic's value, "classic", is matched by no rule anywhere.

ON A COMPUTER, CLASSIC IS THE DESKTOP DESIGN. For a few hours on 3 October 2026 that was a second look called Desktop, beside a Classic that still put the phone's bar and navy band on a computer. The owner, the same day, with a screenshot of Desktop: . So the rooms down the left and the light top bar are now the app's own computer layout (components/DesktopNav.tsx, app/desktop-layout.css), under every look, and a device that had chosen Desktop is simply on Classic again.

#### `lib/unsent.ts`

"Not sent. Try again": a message that met no signal, kept where it was said.

ON THIS DEVICE ONLY, under the conversation and the writer, like a draft (lib/drafts.ts), and under the same prefix, so signing out removes it too.

A RETRY MUST NOT SAY IT TWICE. The signal can drop after the message arrived and before the phone heard so. The database gives every message its own id, so the phone cannot name one; instead it remembers the newest message it had seen, and before trying again it looks for its own words after that. Both times are the server's, so a phone with a wrong clock makes no difference.

#### `lib/updates/feed.ts`

Read an organisation's public news feed (RSS 2.0 or Atom) into stories.

Pure: no network, so tests/church-and-mission-updates.mjs runs it in Node. What comes out is plain text and a link on the organisation's own site; nothing in a feed is ever drawn as HTML.

#### `lib/updates/organisations.ts`

The Adventist organisations whose news Home can show.

Every address here was confirmed as the organisation's own before it was added (12 November 2026). Add one only the same way: a wrong link under an organisation's name is worse than no link.

#### `lib/updates/read.ts`

Reading an organisation's stories, server side, for both the stories API and the picture API (app/api/updates and app/api/updates/picture).

ONLY ADDRESSES WRITTEN IN THE CODE ARE FETCHED. The feed comes from lib/updates/organisations.ts; a story page or a picture is fetched only when it is https on that organisation's own host, as `ownLink` checks. No caller ever names an address.

#### `lib/updates/sample-photos.ts`

Real photographs for the sample church (the tutorial), in place of drawings.

ASKED FOR ON 17 NOVEMBER 2026: the sample looked like a mock-up, and real pictures were wanted.

EVERY ONE IS CC0, dedicated to the public domain by its photographer on Unsplash and kept on Wikimedia Commons, where the dedication is recorded (`page`). CC0 asks for no credit; it is given anyway, here and in public/third-party-notices.txt. None shows a real church member of this app.

THE FILES ARE NOT IN THE REPOSITORY. app/api/updates/sample-photo fetches one of these exact addresses (never one a caller names) and passes the bytes on as this app's own image, so the content policy stays `img-src 'self'`. A copy with no internet, or one that cannot reach Wikimedia, gets the drawing named in `fallback` instead, so a picture is never broken.

#### `lib/url-signal.ts`

Notice when the address changes, including when React cannot.

THE BUG THIS EXISTS FOR: a Director standing on `/admin?room=pairings` presses "Waiting to be approved" on their desk. It links to `/admin?room=approvals`. Same page, same component, so nothing unmounts and nothing re-renders — the address in the bar changes and the screen does not. The desk rail is drawn ON the admin page, so this is not an edge case; it is the most likely press there is. It reads exactly as reported.

Next's App Router gives no hook for this. `usePathname()` does not change, because the path did not. `useSearchParams()` does, but it forces a Suspense boundary onto every statically rendered page that touches it, which is a large change to make for a query string. `popstate` covers the back button only — the browser does not fire it, or `hashchange`, for a pushState.

#### `lib/url.ts`

Only allow http(s) links to become clickable. A material's external_url is entered by an admin/DM; without this guard a value like "javascript:…" would render as an href and run on click (stored XSS). Anything that isn't an absolute http/https URL returns null and is shown as plain, non-clickable text.

#### `lib/use-plan-sync.ts`

Running lib/plan-sync.ts for a screen: when it opens, when the signal comes back, when another device changes something (the account's copy is published, so a change on the phone reaches the laptop while it is open), and a moment after each change here.

With no store (the sample church, a page opened with no signal) or a database that has no account copy yet, it does nothing and says so: the device's copy is all there is, as before.

#### `lib/used-before.ts`

The rooms and places two people have met in before, to tap and not to type.

Asked for on 23 December 2026. They were offered already, but only inside the browser's own suggestion list, which most phones hide until somebody types.

ONLY WHAT THESE TWO USED TOGETHER. A Guide's room for one person is never offered for another: two people sent the same call link can walk in on each other, and a place may be somebody's home.

#### `lib/uuid.ts`

A v4 UUID that works everywhere the app runs.

WHY THIS FILE EXISTS. `crypto.randomUUID()` is a SECURE-CONTEXT api. It is undefined over plain `http://` on a LAN address — which is exactly how a church tries the app on its own machine or office network first — and it is absent in Safari before 15.4. Unguarded it does not degrade, it throws, so whatever the caller was doing fails outright: no attachment, no feedback, no error anybody can act on.

`crypto.getRandomValues()` has no such restriction. It is available on plain http, in every browser that matters, and it is what the fallback uses. So the result is a real random v4 UUID on every platform, not a weaker id on the older ones — which matters because the previous fallback here was `Math.random()`, and a value that merely looks like an id is the kind of thing somebody later treats as one.

#### `lib/video.ts`

Turn a YouTube or Facebook video link into an embeddable player URL.

No SDK, no API key, no dependency: both platforms expose a plain iframe endpoint and that is the entire integration. We never download, re-host or proxy the video — the person's browser talks to YouTube/Facebook directly, exactly as it would in a normal tab. That keeps this free and keeps us on the right side of both platforms' terms, which forbid re-hosting their video.

#### `lib/when-idle.ts`

Something the page will want soon but does not need to open: run once the device has nothing better to do, or after four seconds. Returns the way to call it off.

#### `lib/words/door.ts`

THE FRONT DOOR AND THE SIGN-IN PAGE, in every language the app offers.

The English is not here. It is in components/live/DoorPages.tsx, next to the comment that explains each sentence, and each line below is keyed by that exact English (lib/i18n.tsx, "A word list per screen"). A sentence missing from a language is shown in English, which is always safe.

THESE ARE DRAFTS. They were written by an AI tool, not by people who grew up speaking each language, and a church should have one of its own members read them in the app before relying on them. To review: open the front door, choose the language in the corner, and read the front door, the sign-in page, a wrong password, and "Forgot your password?". Correct the line here.

Rules a translation must keep (tests/translations-say-only-what-english-says.mjs): - the same {placeholders} as the English; - no link, e-mail address or number the English does not have; - role words stay as the app names them (Director, Executive Director), because lib/brand.ts is the one place roles are named.

#### `lib/words/frame.ts`

THE WORDS AROUND EVERY SCREEN, in every language the app offers: the bar along the bottom (components/TabBar.tsx), the signed-in header (components/LiveAppShell.tsx) and the Language card in Settings (components/ReadingSettings.tsx).

Kept short on purpose, because the bar and the header are on every page and so is this list. Keyed by the exact English in those files; anything missing is shown in English. DRAFTS written by an AI tool, for a native speaker to read in the app. The rules a translation keeps are at the top of lib/words/door.ts.

#### `lib/words/two-step.ts`

THE CODE SCREENS OF TWO-STEP SIGN-IN, in every language the app offers: the code after a right password, and the screen in front of the app while the code is owed (components/live/TwoStep.tsx), with the refusals the sign-in service can give (lib/live/two-step.ts).

Keyed by the exact English in those two files; anything missing is shown in English. DRAFTS written by an AI tool, for a native speaker to read in the app before a church relies on them. The rules a translation keeps are at the top of lib/words/door.ts.

Setting two-step sign-in up, in Settings, is not translated yet and shows in English.

## A.4 Scripts

#### `scripts/audit-gate.mjs`

Known security advisories against this app's packages, and the ones this project has decided to live with, for now and for a stated reason.

node scripts/audit-gate.mjs

WHY. In October 2026 `npm audit` reported 76 findings, all from two causes inside the Study Room's editor that had no fix yet. A number like that stops being read: the 77th, from something new and fixable, would sit in the same pile. So each accepted advisory is written down by its id in security/accepted-advisories.json, with why and a date to look at it again, and this gate fails on anything of moderate severity or worse that is not there, and on any acceptance whose date has passed. Asked for on 26 October 2026. Layer 1 in docs/SECURITY-LAYERS.md.

It reads the lockfiles only: nothing is installed and no package's install script runs. It needs the npm registry, so it runs in CI (.github/workflows/audit.yml, every week and on every change to a lockfile) rather than in `npm run verify`, which works with no network.

#### `scripts/blocksuite-aliases.mjs`

Where `@blocksuite/*` imports actually point, in one place.

WHY THIS EXISTS, AND IT IS NOT A PREFERENCE. Every @blocksuite package's `exports` map points at its own TypeScript SOURCE -- "./src/index.ts" -- with no `types` condition and no `main`. Two things follow, both measured rather than assumed:

* `tsc --noEmit` pulls their source into OUR program and fails on it: "Cannot find name 'VirtualKeyboard'", "'priorityTarget' is used before its initialization". Their files, our gate, and skipLibCheck cannot help because these are .ts in the program rather than .d.ts.

* A bundler reading the same map gets raw Lit decorators (`@prop()`) and the `accessor` keyword, and the build dies on syntax.

Every package also ships a complete, compiled `dist` with .js and .d.ts. So both problems have one answer: resolve @blocksuite to dist. This file computes that mapping from each package's own exports map rather than guessing the layout -- which matters, because a handful of subpaths do not mirror it (`@blocksuite/affine-gfx-turbo-renderer/painter` is a worker file, not a directory).

#### `scripts/build-bible.mjs`

Makes public/bible/ from the USFM files eBible.org publishes.

node scripts/build-bible.mjs kjv=<folder of .usfm>

Run by hand when a text is updated, never in a build: the files it writes are in the repository, so a church's copy needs nobody's server to open one.

THE WORDS ARE NOT TOUCHED. Scripture is not ours to edit. So this keeps every word and mark, and leaves out only what is not the text: footnotes, cross-references, Strong's numbers, printed paragraph signs, and the headings editors add. tests/the-bible-beside-the-notes.mjs pins a digest of what it writes.

One file a book: { n: name, c: [chapter, ...] }, a chapter being its verses in order, chapter[0] the words above verse 1 (a psalm's title). Inside a verse "\n" starts a new paragraph and "\t" a new line of poetry. `h`, where there is one, is the words above a later verse: { "119:9": "BETH" }.

#### `scripts/build-related.mjs`

Makes public/bible/related/ from OpenBible.info's cross references.

node scripts/build-related.mjs <cross_references.txt>

The file is a line for each pair: from verse, to verse (or verses), votes. Kept for a verse: the eight with the most votes, and none with fewer than two. A pair whose second half runs into another chapter is left out, because the app shows a place inside one chapter. docs/BIBLE-TEXTS.md says where the file comes from and what its licence asks; that a change was made is part of it.

#### `scripts/check-links.mjs`

Does every resource on the shelf still open?

WHY THIS EXISTS. The starter kit is nineteen links to other people's websites. Nothing in this repository controls them. A publisher reorganises, a PDF moves, a ministry lets a domain lapse — and the church finds out when an Explorer taps a resource on their first day and gets a 404. That is the worst possible moment for it, and nothing else in the test suite would ever notice, because every other check reads the source rather than the internet.

It could not be written to run where it was written: that sandbox has no route out, so `curl` to any of these hosts fails at the proxy. GitHub Actions does have a route out, which is why this runs there rather than in `npm run verify`.

node scripts/check-links.mjs

#### `scripts/commit-message-teaches.mjs`

Refuses a commit message that does not teach.

What "teaches" means here, and only this (so it is hard to argue with and easy to meet): a subject line, then a body of real sentences, with at least one line that says WHY (the problem, the cause, the reason for the choice). Merge, revert and fixup commits, and Dependabot's, are left alone.

node scripts/commit-message-teaches.mjs <message-file>

#### `scripts/complete-guide-shots.mjs`

Every screen of the sample church, for the two general guides.

THE LIST OF SCREENS IS READ FROM THE APP, NOT WRITTEN HERE. For each sample person it opens every room in their Menu and, inside each room, opens the folder list and visits every folder it finds. A room or folder added later is photographed the next time this runs, without anybody remembering to add it; one that is removed simply stops appearing. That is what keeps the guides honest about what the app shows today.

Sample people only (lib/demo/seed.ts): nothing here can photograph a real member, because the app is started with no database.

npm run build && node scripts/run-next.mjs start -p 4321 node scripts/complete-guide-shots.mjs 4321 # everything node scripts/complete-guide-shots.mjs 4321 phone # one part: phone, # computer or extras

#### `scripts/excalidraw-assets.mjs`

Puts the drawing board's fonts where the app itself serves them.

WHY. Excalidraw draws its hand-lettered text with its own fonts, and when it is not told where they are it fetches them from esm.sh. This app's Content-Security-Policy (next.config.mjs) allows fonts from 'self' and nowhere else, on purpose -- so without this, every word on a drawing would fall back to a plain system font, silently, in production only. And a church app asking a CDN for a font on every drawing tells that CDN who is drawing.

So the fonts are copied out of the installed package into public/excalidraw/ before every build and every dev server, and components/draw/DrawingBoard.tsx points Excalidraw at /excalidraw/. They come from node_modules, so they are always the version the code expects and nothing binary is kept in git.

LEFT OUT: Xiaolai, the Chinese, Japanese and Korean handwriting face. It is thirteen megabytes on its own, against about half a megabyte for the rest, and is only asked for when somebody writes those scripts on a drawing. Then the policy refuses the CDN and the browser uses a system font that has them, so the words still appear, in a plainer hand.

#### `scripts/fake-supabase.mjs`

A stand-in for Supabase, so the LIVE screens can be rendered and looked at.

WHY THIS EXISTS. The live screens only render when the app is in live mode AND somebody is signed in AND their profile loads. Without all three they redirect to the sign-in page, so "it did not show the placeholder" was the most anyone could verify — and that is a long way from "the screen works". Four screens shipped a placeholder for weeks precisely because nobody could see them.

This answers the handful of PostgREST and Auth calls those screens make, with obviously-fake data, so a browser can drive the real components end to end.

It is a TEST FIXTURE and nothing else. It grants everything it is asked for, which is exactly right here and would be catastrophic anywhere near a real deployment — so it binds to localhost only and refuses to start unless NODE_ENV is undefined or 'test'.

#### `scripts/fresh-install.sh`

*No header comment.*

#### `scripts/gen-icons.mjs`

Generate every icon this app serves, from the one definition of the mark.

npm run icons

Run this after changing the logo (components/SentryBeaconMark.tsx) or the brand colours (lib/brand.ts), and commit what it writes. tests/brand-consistency.mjs fails if you forget, which is the whole reason it exists — was a real bug, and the cause was a regenerated component with stale icon files still committed beside it.

Two things this has to get right, both learned the hard way:

1. It writes the filenames the manifest ACTUALLY references. The first version wrote icon.svg and icon-maskable.svg into the beta repo, whose manifest points at icon-beta.svg — so the app kept serving the old lighthouse and the home screen never changed. The manifest is now read and every filename it names gets written.

#### `scripts/guide-shots.mjs`

Capture the pictures the setup guide walks you through.

SEPARATE FROM scripts/screenshots.mjs ON PURPOSE. That one photographs the PRODUCT — a Guide's desk, a conversation — for the README, to answer "what is this?". These photograph the JOURNEY a person setting it up actually takes, to answer . Different audience, different moments, and mixing them would mean every README refresh silently rewrites the guide's illustrations too.

npm run build && node scripts/run-next.mjs start -p 4310 node scripts/guide-shots.mjs 4310

Every shot is the real app running with its own sample people. Nothing is composed or retouched. If a screen changes, rerun this — a screenshot is the one kind of documentation that rots with nothing failing.

#### `scripts/lib/changed-files.mjs`

What `git status` says has changed, parsed.

ITS OWN MODULE SO IT CAN BE TESTED. Living inside ship.mjs it could not be: importing that script runs it, prints a usage message and exits. A helper that cannot be tested is exactly where a bug like the one below survives.

#### `scripts/lint.mjs`

There is no linter in this project, and this says so out loud.

WHAT `npm run lint` USED TO DO. It ran `next lint`, which found no ESLint configuration, and so opened an INTERACTIVE WIZARD asking which style you would like -- and a stray Enter writes a config file into the checkout. A developer's first read of a codebase should not begin by being asked to make a decision nobody has made, in a prompt that looks like an error.

WHAT THAT HID, which is the part worth knowing. ESLint is not in devDependencies, there is no .eslintrc or eslint.config anywhere, and neither the verify gate nor CI has ever run it. Meanwhile the source carries 45 `eslint-disable-next-line` comments across 7 files -- 42 of them for react-hooks/exhaustive-deps. Every one of them READS as a considered suppression that somebody weighed, and not one has ever suppressed anything, because no linter has ever run to be suppressed. That is a misleading comment repeated 45 times, which is worse than no comment at all.

#### `scripts/live-journey-check.mjs`

Does the LIVE app work, end to end, before a real church depends on it?

WHY THIS IS SEPARATE FROM tests/e2e. Those run against the sample-data build, which is the right thing for most checks and useless for this one: live mode is a different code path, reached only when NEXT_PUBLIC_SUPABASE_URL and _ANON_KEY are set at BUILD time. Four live screens once shipped a placeholder for weeks because nobody could see them.

It answers the question asked before a domain is pointed at anything: if a Director invites somebody tomorrow, does every screen in that journey exist?

node scripts/fake-supabase.mjs 4397 (or with TLS, see below) NEXT_PUBLIC_SUPABASE_URL=https://localhost:4397 \ NEXT_PUBLIC_SUPABASE_ANON_KEY=test-key npm run build node scripts/run-next.mjs start -p 4930 node scripts/live-journey-check.mjs 4930

#### `scripts/live-screens-check.mjs`

Does each live screen actually mount its own component?

WHY A BROWSER AND NOT A GREP. The live-or-tutorial choice is made at runtime, per visitor, in lib/tutorial.tsx. Reading the source tells you a branch exists; only a browser tells you which way it went. Four screens spent weeks showing AppShell's "This live screen is being connected" placeholder while their source looked perfectly reasonable.

npm run build && node scripts/run-next.mjs start -p 4320 node scripts/live-screens-check.mjs 4320

Needs NEXT_PUBLIC_SUPABASE_URL and _ANON_KEY set at BUILD time, because that is what puts the app in live mode. It does not need the database to answer: a screen that renders its own loading state has proved the point, and a screen showing the placeholder has proved the opposite.

#### `scripts/offline-files.mjs`

Writes the list of files the app needs to work with no signal, once per build, for the service worker to keep (app/sw.js/route.ts).

WHY THIS FILE EXISTS. The worker used to keep the pages and nothing else. The code those pages run was kept only once something had asked for it, so a phone kept exactly what its owner happened to open while online. Measured on 16 October 2026 with the server stopped, after opening Home and the Church online: 10 of 27 screens opened. Three showed "Beacon needs a fresh copy" because a piece of their code had never been fetched, fourteen showed "You're offline" or nothing, and the Tuner, the Conductor, Pieces and Play all failed, because each is loaded only when its folder is opened. An app that says it works offline has to keep its code before it is asked for.

Nobody can write that list by hand: the bundler names the files and splits them differently on every build. So the bundler writes it, from what it knows about every chunk:

#### `scripts/pdf-decoders.mjs`

Puts pdf.js's picture decoders where the app itself serves them.

WHY. Most scanned PDFs hold their pages the way a fax does (CCITT or JBIG2), and some as JPEG 2000. pdf.js unpacks those with WebAssembly, which this app's security policy does not allow (next.config.mjs), and when it cannot, it draws the page BLANK and says nothing. Found on 23 December 2026 with an old hymnal page: white paper in the Library and in the Music room alike.

pdf.js ships the same decoders as plain JavaScript for exactly this. They are copied out of the installed package into public/pdfjs/ before every build and every dev server, so they are always the version the reader expects, and lib/pdfjs.ts says where they are. A phone fetches one the first time it opens a PDF that needs it, from this site and nowhere else. The policy is not touched.

#### `scripts/refresh-docs.mjs`

Every picture and every printed guide, in one command.

npm run docs:refresh build, then every picture and every PDF npm run docs:refresh -- --no-build use the build already in .next npm run docs:refresh -- --pictures pictures only, no PDFs

WHY ONE COMMAND. Until 6 October 2026 a new edition was eight commands run by hand in the right order against a server started by hand: four picture scripts (the README, the setup guide, the illustrated walkthrough, the general guides in three parts), the reference appendices, the two general guides, and the two printed manuals, which were then copied by hand from docs/handbook/pdf/ to the names the README links to. That last step was written down nowhere. A church that copies this app, or a developer who changes a screen, should be able to bring every picture and every guide up to date without knowing any of that.

#### `scripts/run-next.mjs`

*No header comment.*

#### `scripts/same-code.mjs`

Prove a change touched only comments and blank lines.

Compiles every changed .ts/.tsx/.js/.mjs file twice, as it is in <base> and as it is on disk, with comments removed, and compares the two. Identical output means the program did not change. Exits 1 and names the file when it did, or when a file was added or deleted.

node scripts/same-code.mjs [base] (default: HEAD)

#### `scripts/screenshots.mjs`

Capture the README screenshots from the running app.

npm run build && node scripts/run-next.mjs start -p 4300 node scripts/screenshots.mjs 4300 (every picture) node scripts/screenshots.mjs 4300 conversation (just the named ones)

WHY THIS IS A SCRIPT AND NOT A FOLDER OF SAVED IMAGES. A screenshot is a claim about what the app looks like today, and it is the one kind of documentation that rots without anyone noticing — nothing fails, the picture just quietly stops being true. Regenerating is one command, so when a screen changes there is no excuse.

It did rot: from 16 September to 3 October 2026 the README showed the left column and the header strip that the bottom bar replaced, a conversation that now opens in its bubble, and none of the Office. Nothing failed.

#### `scripts/setup.mjs`

`npm run setup` — connect this app to your own database, without editing code.

WHY THIS EXISTS. Everything needed to run a real Hope Beacon already ships in this repository: the whole schema, the security rules, the sign-in gateway. The only thing standing between a fresh clone and a working church app was two settings, and the instructions for them lived in a document that asked a non-programmer to create a file with a leading dot, in the right folder, with two exact variable names spelled correctly and no trailing spaces.

That is not a setup step, it is a spelling test, and it is the one that was failing people. This script asks two questions and writes the file.

It never touches the network and never sends anything anywhere. It reads two values you paste, checks their SHAPE only, and writes them to `.env.local`, which .gitignore already refuses to commit.

#### `scripts/ship.mjs`

Gate, commit, push. One command, so the three cannot drift apart.

node scripts/ship.mjs <message-file> node scripts/ship.mjs --dry-run <message-file>

WHY THIS EXISTS, AND IT IS NOT TIDINESS.

Shipping was a block of shell written fresh each time: run the gate, read the verdict, commit, push. Written fresh each time means wrong differently each time, and it produced two real faults in one afternoon.

ONE. TWO ARMED JOBS AT ONCE. A push job left running from an earlier change was still alive when a second was started. Both watched the same tree and both read the same message file off disk, so the first committed a source change under a message written for something else, and the second committed the build stamp under the same message again. The history ended up with two commits, 27 minutes apart, carrying one sentence between them and neither of them describing what it contained.

#### `scripts/stamp-build.mjs`

Stamps one build identity into lib/build-info.ts before every build.

WHY THIS FILE EXISTS. The build id used to be computed inside next.config.mjs as Date.now(), and that config is evaluated more than once: the browser bundle took its value from one evaluation and the server route took its value from another. They disagreed, so the app compared its own id against the server's, found a difference that was never real, and announced "A new version is ready" forever. An update prompt that is always on is worse than no prompt, because people learn to ignore it.

Writing the value to a file makes it a compiled-in constant on both sides. One build, one id, no clock involved, nothing left to evaluate twice.

HOSTING. This reads the environment variables the common hosts already set, and falls back to a timestamp when it recognises none of them — so it works on Vercel, Netlify, Cloudflare Pages, GitHub Actions, a container, or a laptop, with nothing to configure anywhere.

#### `scripts/third-party-notices.mjs`

Writes public/third-party-notices.txt: every open-source package this app is built from, with its licence.

WHY. Almost every package here is under a licence (MIT, ISC, BSD, Apache-2.0, MPL-2.0) that asks for its notice to go with every copy, and the minified code a browser downloads is a copy. The build strips those notices out of the code, and until 1 October 2026 nothing put them back: the licence audit of that day found no notice anywhere in the built app. Settings -> General now links this file ("Code from other projects").

WHAT IS LISTED. Every production dependency in package-lock.json that is actually installed -- not only what reaches the browser, which would need the bundler's opinion and could miss something. Development tools are left out: they never reach anybody.

WHERE THE TEXT COMES FROM. Each package's own licence files, word for word. A package that ships none gets its declared licence named, its author and source, and the standard text of that licence once at the end of this file, taken from another installed package's own copy -- never typed from memory.

#### `scripts/unused-exports.mjs`

List exports in app/, components/ and lib/ that nothing uses: the name appears once in its own file and nowhere else in the repository (code, tests, SQL, docs). Candidates to delete, not verdicts.

node scripts/unused-exports.mjs

#### `scripts/verify.mjs`

One command that runs every guard.

npm run verify static guards only (no server, no browser) npm run verify:all the above plus every end-to-end walk --walks-only build and walk, skipping the static guards (CI runs those once, elsewhere) --shard=2/4 walk only every fourth suite, starting at the second, so CI can split them --quick the emergency lane: typecheck, build and the safety checks below

The e2e half owns the server: it picks a free port, waits for the build id it just built (a stale server would answer with old code), and always tears down.

#### `scripts/walkthrough-shots.mjs`

Photograph the app the way a member actually meets it, for the illustrated guide.

THREE SHOT SCRIPTS, AND THEY ARE NOT INTERCHANGEABLE.

scripts/screenshots.mjs the PRODUCT, for the README: "what is this?" scripts/guide-shots.mjs the SETUP JOURNEY: this one the MEMBER'S JOURNEY: "how do I use it?"

Mixing them would mean a README refresh silently rewrote the member's guide.

PHONE-SHAPED ON PURPOSE. Every one of these is taken at 390x844, because that is what the congregation is holding. A guide illustrated with desktop windows teaches people to look for things where they are not. The two Director screens are the exception and say so: approving members is desk work.

#### `scripts/woff2-names.mjs`

Reads the names a font file carries about itself: who made it, and under what licence. WOFF2 only -- the format every font this app serves is in.

WHY THIS EXISTS. The drawing board's fonts are copied out of Excalidraw's package and served from this app (scripts/excalidraw-assets.mjs). Most of their licences ask that the licence go with every copy, and the copies served here lost it: the subsetting that makes them small keeps a font's name table and nothing else. So the licence file written next to them is read out of the fonts themselves, and cannot drift from what is actually served. Found by the licence audit of 1 October 2026.

No dependency: a WOFF2 file is a table directory followed by one Brotli stream, and Node can undo Brotli on its own. The name table is never transformed, so it can be read straight out of that stream.
