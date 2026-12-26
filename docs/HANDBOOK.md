# Hope Beacon: The Complete Handbook

Everything needed to run Hope Beacon, move it to a new project, and keep it working. Written for the people who run a church, and for the AI tools that will be asked to continue the work.

**Version:** 4 October 2026 · **Applies to:** migrations through `20261003130000` · **Licence:** MIT · **Source:** the Open-Sentry-Beacon repository on GitHub (a church's own copy points this at its own repository: `SOURCE_URL` in `lib/brand.ts`)

> **NOTE** · How to read this
>
> **Running a church?** Parts 1 to 5 are yours. They assume no technical knowledge and nothing needs installing.
>
> **Setting the app up, or moving it?** Parts 6 to 12. Follow them in order; each one checks the one before it.
>
> **Copying it for your own church?** Part 7 opens with what a copy gets, how to stand it up, and the one thing the licence asks of it.
>
> **An AI tool picking this up?** Part 13 is written for you and states the invariants you must not break.
>
> **Handing this to a member rather than an administrator?** Give them `HOW-TO-USE` instead, printed as `Hope-Beacon-How-To-Use.pdf`. It is the same app explained in pictures, phone-shaped, with nothing in it about databases or deployment.
>
> **The pictures** are the real app, photographed in its sample church: the people in them (Maria Santos, John Reyes, Pastor Ramos and the rest) are invented, and nobody real appears anywhere in this handbook. Where the sample church differs from a church's own app, the caption says so.

1. [What the app is](#1-what-the-app-is)
2. [The roles](#2-the-roles)
3. [The journey](#3-the-journey)
4. [Running it, week to week](#4-running-it-week-to-week)
5. [Getting it onto a phone](#5-getting-it-onto-a-phone)
6. [Email, end to end](#6-email-end-to-end)
7. [Moving to a new project](#7-moving-to-a-new-project)
8. [Every setting, in one place](#8-every-setting-in-one-place)
9. [The database and its rules](#9-the-database-and-its-rules)
10. [What it costs](#10-what-it-costs)
11. [Data protection](#11-data-protection)
12. [When something breaks](#12-when-something-breaks)
13. [For an AI tool continuing this](#13-for-an-ai-tool-continuing-this)
14. [What is not finished](#14-what-is-not-finished)

## 1. What the app is

Hope Beacon is a discipleship app for one church. A member of that church walks alongside one other person at a time, and the app carries what that takes: the conversation, the readings, the prayer requests, and a quiet record of how far along the journey somebody has come.

Three things define it, and every decision in the rest of this handbook comes back to one of them.

### It is invitation only

There is no public sign-up and there never will be. Somebody at the church enters a name and an email address, the app sends an invitation, and that is the only door. A stranger who finds the web address sees a sign-in screen and a tutorial, and nothing else.

### A conversation belongs to two people

What an Explorer says to their Guide is readable by those two and no other account in the app. Not other Guides, not Directors. It is encrypted on its way and where it is stored, but not end to end: whoever runs the church's database could reach it there, outside the app, which is why the privacy manual limits who that is. The only exception is a safeguarding report, which a Director may read in place, and the app says so plainly on the screen where a report is made.

![A conversation, in the sample church. The line at the top says who can read it: the two people walking together, and nobody else.](screenshots/walkthrough/09-conversation.png)

### A message can be corrected, or taken back

**You can edit or delete your own messages, and only your own.** An edited one is marked **edited**, because the other person read the first version and a silent rewrite is a way to make somebody doubt what they remember. A deleted one leaves a line saying **"You deleted a message"** or **"Maria deleted a message"** — never a gap, because a message that vanishes without trace reads as one that was never sent, and the other person is left believing they imagined it.

**Deleting removes the words from the conversation, not from the record.** What the message said is kept where neither of you can read it, and a Director sees it only when a safeguarding report is being looked at. This is the same rule as the Guild Room, where a reported post's words are copied into the report before anybody can remove them: the first thing somebody does after being reported is delete. Take back a message you regret and it is gone from the screen; it is not gone from the account of what happened.

> **CAUTION** · Until 9 September 2026, either person could rewrite the other's words
>
> The rule that lets a recipient mark a message as read was written in a way that also permitted editing the whole message, including one you did not write, with nothing shown on screen. Nobody appears to have used it. It is closed, and the conversation is now the one thing in this app that only its author can change.

### A reply, a reaction, a voice message

Since 1 October 2026 a conversation does what the messaging apps people already use do. **Reply** to one message so the answer carries a quote of it, **react** with one of six (praying first, because "I'm praying for you" is the reaction a Guide and an Explorer reach for most), and **speak** a voice message of up to two minutes. Part 4, *The conversation*, says how. The same rule covers all three: they belong to the two people in the conversation and nobody else.

All three need the database update that came with them (migration `20261001120000`). On a database without it the conversation is exactly what it was, the words, the photos and the live refresh, and the three are simply not offered. Part 9 says why that matters.

**A voice message plays slower or faster.** The round button beside it goes from 1 to 1.5, 2 and 0.75. It changes what the listener hears and nothing else.

**A message that meets no signal stays where it was said**, marked **Not sent**, with **Try again** and **Delete**. It is kept on that device only and goes at sign-out. Trying again first looks whether the message arrived after all, so it is not said twice. A photo or a voice message that does not go is not kept this way; it says so and has to be chosen again.

### Nobody can flood a room

**One account can send forty messages a minute and no more**, across the conversation, the Guild wall and the Guides' room. That is two a second held for a full minute, which nobody types; it is set to stop a script rather than a person, and somebody who somehow reaches it is told plainly to wait a moment rather than shown an error code.

**Files and reactions have their own ceilings.** Ten files a minute into a conversation, because forty ten-megabyte photos a minute is not a limit, it is a storage bill. Thirty reaction changes a minute, because a reaction is one tap and every change wakes the other person's screen.

**It bounds the machine, not the behaviour.** Forty unkind messages a minute is still forty unkind messages, and the answer to that is the report route and a Director — the same answer as everywhere else in this app. No counter substitutes for a person whose job it is to look.

### The limit is people, not computers

A Guide walks with at most as many Explorers as the church has set, and the database enforces it rather than the screen. The figure starts at five, which is roughly what one person can actually walk with, and a church can change it. The app will run a church of a hundred without complaint, even on the free plans; [What it costs](./WHAT-IT-COSTS.md) has what each plan allows. What it cannot do is find you a sixth Guide. Growth here means recruiting and training people, and the app is built to keep that constraint visible rather than hide it behind a number that keeps rising.

## 2. The roles

A person's role is chosen when they are approved, and it decides everything they can see for as long as they are in the church. **Nobody can change their own role, including the church's most senior leaders.** That is enforced in the database, not in the app.

| Role | What they do | What they can see |
| --- | --- | --- |
| **Explorer** | Walks the journey. Reads what their Guide sends, talks with them, asks for prayer. | Their own journey, and their conversation with their Guide. Nothing about anybody else. |
| **Guide** | Walks with up to the church's own limit of Explorers. Chooses what to share and when. Recommends new people, but cannot invite them. | Only the Explorers paired with them. Never another Guide's people. |
| **Director** | Runs the church. Invites, approves, pairs, and reads safeguarding reports. | Everyone in their church and the counts behind them. Not private conversations, except inside a report. |

> **NOTE** · Senior leadership
>
> Directors are appointed by the church's senior leadership, never by another Director. One senior account is the root of authority: it cannot be suspended or removed by anybody, including itself, so a church can never lock itself out of its own app. Whoever sets the app up holds it first. Guard its password the way you would guard the keys to the building.

### What an Explorer's shelf opens with

The starter shelf is the same nineteen resources for everybody, but an Explorer is shown eight of them first, in this order:

> A Bible they can read on a phone · Jesus 101 · The Desire of Ages · Steps to Christ · BibleProject · Discover Bible Guides · What Seventh-day Adventists Believe · Sabbath School this quarter

**One doctrinal page, deliberately.** Somebody deciding whether to follow Jesus is not helped by being handed the twenty-eight fundamental beliefs and the full prophetic history on their first day, and the Guide walking with them is the right way to meet the rest.

Nothing is hidden. The Great Controversy, the collected writings of Ellen G. White, the quarterly archive and the General Conference publications are all still in the shelf for everyone else, and for an Explorer the moment they go looking. What changed is only what is put in front of somebody first.

![The shelf, as an Explorer sees it. First on it is a Bible they can read on a phone, with whole books saved for reading with no signal.](screenshots/walkthrough/07-explorer-library.png)

The shelf is a constant in `lib/starter-kit.ts`, not a table, so it costs no storage and no query. `tests/the-explorer-starts-with-jesus.mjs` keeps the short list short. The twenty links point at other people's websites, so `links.yml` checks weekly that every one of them still opens.

## 3. The journey

Five stages, and an Explorer moves through them at their own pace. The stage is a note for the Guide, not a score, and nothing in the app hurries anybody along.

| Stage | What it means |
| --- | --- |
| **Beginner** | Just beginning. Somebody has said yes to being walked with. |
| **Connect** | Building rapport. Getting to know each other. |
| **Care** | Walking alongside. The longest stage, and usually the most valuable. |
| **Call** | A point of decision. |
| **Cultivate** | Growing in faith after that decision. |

![An Explorer's page, as their Guide sees it. The journey reads left to right, and this Explorer has reached Connect, the second stage.](screenshots/walkthrough/10-journey.png)

The first stage was called *Create* until August 2026. That named what the church was doing; *Beginner* names where the Explorer is, which is whose journey it is. Nothing changed in the database, so no history moved.

A sixth idea sits behind these: **Commission**. An Explorer who has been walked with becomes a Guide, and walks with somebody else. That is the whole point of the design, and it is the only kind of growth that does not run out.

## 4. Running it, week to week

### Inviting somebody

**Step 1.** Sign in as a Director, open **Admin**, then the **Approvals** room.

**Step 2.** Enter their name and email address, choose the role, and press **Send invitation**.

**Step 3.** They receive an email written for that role. An Explorer, a Guide and a Director each get a different message, because each is being asked for something different.

**Step 4.** They choose a password. That is what finishes the sign-up.

**Step 5.** They appear under **Awaiting approval**. Approve them, and they can enter.

![A Director's Approvals, on a computer, with the rooms down the left side. A name a Guide put forward waits at the top with Invite; somebody who has signed up waits below with Approve and Disapprove. The desk on the right counts what is waiting.](screenshots/walkthrough/14-approvals.png)

> **CAUTION** · One live invitation per person
>
> Sending a second invitation to the same address switches off the first. If somebody says the link does not work, ask whether they have two emails, and tell them to use the newest one. Never open somebody else's invitation link yourself: it works once, and opening it signs you out and starts their sign-up on your device.

### Pairing a Guide with an Explorer

Open the **Pairings** room, choose one of each, and press **Create pairing**. They can talk from that moment. A Guide already carrying five will not appear in the list, because the database will not allow a sixth.

**The ceiling is the church's, and a church can move it.** A Guide walks with as many Explorers as the congregation has set, enforced by the database. It may be raised in Church settings, up to a hundred. Only a church leader can, and only for their own church: a Guide can never give themselves more people.

Five was the original figure and the number the discipleship shape was designed around. Raising it does not make one person able to walk with more people; it makes the app stop refusing. What the cap protects is not the servers, it is the Explorer at the bottom of a long list.

Raising it is a decision, not a drift. Five is the number the design is built around because it is how many people one person can actually walk with.

**The one number worth watching is unpaired Explorers.** An Explorer with no Guide has been invited into an app where nothing happens. Your dashboard opens on that number for exactly this reason.

### Seeing an Explorer's profile

A Guide opens an Explorer from **People**, and their page has **Profile** beside **Message**: what that person chose to say about themselves, with their picture. A Director opens anybody from the rooms of people in **Admin**, where every row has **Profile** too. Faces are shown wherever a Guide or a Director reads a list of names, when the person has chosen one; everybody else is two initials on a circle.

Nothing new is shown to anybody by this. A Guide sees the profile of the people they walk with and nobody else's, and the address somebody was invited at and the day they arrived stay with the Directors, as they always did.

### Your Guide is a real person

An Explorer's screen opens with the person walking with them: their picture, their name, their city and what they said they care about. All of it is what that Guide typed on their own profile.

It was a name on a line, and everything else on that screen is generated (the greeting, the stages, the notices), so a name in the same typeface as the rest proved nothing. Somebody who has been handed a stranger's name by an app has no way to tell whether anybody is really on the other end, and the whole product rests on them believing there is.

> **IMPORTANT** · Ask your Guides to set a picture
>
> Almost none have one. Where there is no photograph and no icon the card falls back to two initials on a coloured circle, which is exactly the problem it was built to solve. A Guide's own screen now asks them for one and stops asking the moment either is set. An icon is a single tap, on **Profile**.

Nothing else about the Guide reaches the Explorer: no birthday, no contact details, nothing anybody else recorded about them.

### Finding one person

The approved list gets long. Once it passes five accounts a search box appears above it: type any part of a name and the list narrows as you type, showing "4 of 37" so a short list is never mistaken for a lost account.

Past six accounts the list gets a scroll bar of its own rather than growing down the page. Forty accounts is roughly four thousand pixels, and every control above the list, the search box and the bulk buttons, used to scroll out of sight the moment somebody started reading names. Now the roll and the things you do to it stay on screen together.

### The "New" mark

Anybody who finished signing up in the last seven days carries a green **New** badge on the rosters and on a Guide's cards. It works out the answer from the date every time it draws, so it can never be left on somebody by mistake, and it counts from when they chose a password rather than when a Director typed their address.

The badge gives a soft ring twice when the screen draws, then stops. A mark that pulses forever is a mark people stop seeing, and then it is only noise on somebody's name. Every role gets the same badge, which is deliberate: a different mark for a new Explorer would tell everybody who can see the list which members are Explorers, and the app takes care elsewhere not to say that.

A device set to reduce motion gets a still outline instead of the ring.

### Disapprove, or delete

These are different acts and the difference matters.

|  | Disapprove | Delete |
| --- | --- | --- |
| **What happens** | The account is switched off. They cannot enter, but they and their history stay. | The account, its messages and its pairings are removed for good. |
| **Reversible** | Yes. Approve them again. | No. |
| **Their email** | Still in use by that account. | Freed. They can be invited again as a brand new member, in any role. |
| **Use it when** | Somebody is away, or you are looking into something. | Somebody has left, or an account was created by mistake. |

Delete asks a second time in the row itself rather than through a browser pop-up, because on a phone that dialog appears under the thumb that just tapped Delete and the button dismissing it is the one that agrees. It says what will go before it goes. The removal is recorded in a log that outlives the person it describes, so a church can always answer who removed whom and when.

**The dangerous buttons are smaller and red, and they are the only red in the app.** Delete, Remove, Disconnect and Disapprove are drawn one size down from an ordinary button, in red on white rather than filled. They are still a full touch target, because discouraged is not the same as fiddly, but they no longer look like the thing to press.

**Change Guide**, beside Disconnect, gives an Explorer a different Guide in one step. Choose the new Guide and press **Change Guide**: the first pairing ends, a new one begins, and the Explorer keeps their place on the journey. The conversation with the first Guide stays between the two of them, to read and not to add to: once a pairing has ended or is paused, nothing new goes into it, no message, photo, appointment or study. Each can still take back their own words. The new Guide starts a new one. Nobody in leadership is ever part of a conversation, so changing a pair never lets a church leader read one. A pairing cannot be edited onto other people any other way: the database refuses it.

**Who may make whom what.** Only the church's senior leadership makes somebody a Director, by invitation or by changing a role, and only senior leadership approves somebody who signed up as one. A Director approves, disapproves and changes the role of Guides and Explorers in their own church. Nobody changes their own role, and nobody reaches the root senior account from inside the app. Suspension, guardian consent and the record of who approved whom each have their own step and are never written by hand. These rules are kept by the database, and tested as invented people on every fresh install (`supabase/tests/a-leader-stays-within-their-rank.sql`).

**Who answers for whom.** The Director who brought a Guide or an Explorer into the app, by inviting or approving them, is responsible for them. That Director looks into it with the leadership tools (pairings, journey stages, counts and dates, reported messages), never by reading the conversation. The app keeps who sent each invitation and who approved each person, so the responsible Director can always be found. Any Director can still suspend an account or end a pairing at once to keep somebody safe; the responsible Director follows up. That follow-up is the church's procedure, written in its privacy manual; the app does not enforce it.

A Director asked for this. Disconnect was larger than the thing beside it and read as the more inviting of the two. The thing beside it was not a button at all: *Connect* is the name of the second stage of the journey. The screen now says **Stage · Connect** in that stage's own colour, and a status can no longer be mistaken for an action.

Both presses of a two-step removal are red: the first says the path is dangerous, the second is the act itself. That was backwards in one place, where the harmless first press was red and the irreversible confirmation was grey.

### Acting on several accounts at once

Every row in the approved list has a tick box. Tick a few, or use **Select all**, and two buttons appear: **Disapprove selected** and **Delete selected**.

Three things about it are worth knowing before you use it on twenty people.

- **Select all means what you can see.** With a search showing four of thirty-seven, it takes those four. It never quietly reaches the rows the search is hiding.
- **The confirmation names everybody.** Not "delete 12 accounts", but the twelve names, because there is no way to check afterwards and no way to undo.
- **One refusal does not undo the rest.** If the database refuses one person, for instance a Director you may not act on, everybody else is still done and you are told which one failed and why.

> **NOTE** · Who may delete whom
>
> Decided by the database, not the screen. Senior leadership may act on anyone in a church they oversee. A Director may act on Guides and Explorers only, never another Director. Nobody may act on themselves, and nobody at all may act on the root senior account. If an action is refused you are told why, in a sentence.

### The conversation

**Open it with Message** on a Guide's page for one Explorer or on an Explorer's own screen, or with the round **Talk** bubble in the corner of every screen, which carries a number when somebody has written. On a phone it fills the screen; on a computer it opens beside the page. **Report** is in its header, in words, far from Send.

**What you see.** Your messages on the right in blue with white writing, theirs on the left in white, as every phone draws a conversation; in the dark looks (Focus and Dark Aero) theirs are a lifted slate instead. Until 7 October 2026 they were a pale teal and a pale sand, which looked like one colour on a phone in daylight and were exactly one colour in the dark looks. Messages sent close together sit together, with the day written between days and the time inside each bubble. **Seen** appears once, under your own latest message, when the other person has opened it: once, and never beside every line, because a receipt on everything is pressure on whoever has not answered yet. 

**Typing and last online.** Under the name at the top, the conversation says when the other person is **typing**, when they are **Online**, and when they were **last online**: a time for today and yesterday, a day after that, nothing after thirty days. Only the two people see it. No leader does, it is counted nowhere, and it has no part in the reminder that two people have been quiet. Only the latest time is kept, to the nearest five minutes when shown. **Settings, General, Typing and last online** turns it off; that deletes the time that was kept, and hides the other person's too. It is off until chosen for anybody under 18. Somebody who gave no birthday is asked once, in the conversation. (Database update `20261224120000`; without it, nothing is shown.)

**Tap a message for what you can do with it.** Holding it, right-clicking it on a computer, or the **⋯** beside it on a computer do the same. A panel rises from the bottom with the message quoted at the top, the six reactions, and then:

| Choice | What it does |
| --- | --- |
| **Reply** | The message box shows what you are answering. Send, and your message carries a quote of it; tapping the quote takes you to the original. **Swiping a message to the right** does the same. |
| **Copy** | Copies the words, and says so. |
| **Edit** | Your own messages only. The words go back into the box; Save, and the message shows **edited**. |
| **Delete** | Your own only, after asking. A line remains saying the message was deleted, never a gap. |
| **Open**, **Remove** | For a photo or a file: open it, or (if you sent it) take it back. |

![Tap a message: the six reactions, then Reply and Copy. Edit and Delete appear only on your own messages.](screenshots/walkthrough/16-message-menu.png)
![A reply carries a quote of the message it answers. The praying hands under the message above it are a reaction.](screenshots/walkthrough/17-reply-and-reaction.png)

**Reactions.** Praying, love, like, haha, wow and sad, in that order. One each per message: choosing another replaces yours, and choosing yours again takes it back. They sit on the lower edge of the bubble; tapping them opens the same panel.

**Photos and files.** The paper clip beside the box sends one. A photo is made smaller and loses where it was taken before it leaves the phone (Part 9), and arrives as the picture: tap it for the full size, with **Save** in the corner. Anything else arrives as its name and size.

**Voice messages.** With nothing typed, the button beside the box is a microphone. Tap it to start; the browser asks for the microphone the first time, and only then. A red dot and a clock show it is recording; **the bin** throws it away and **the arrow** sends it. It stops at two minutes and waits for you; it never sends on its own. Tap, not hold, on purpose: holding a button for a minute is hard on an older hand, and a slipping thumb sends something half said. The microphone is let go of the moment recording stops, so the phone's microphone light goes off when it should.

![Recording a voice message. The clock counts up to the two-minute limit; the bin on the left throws it away, the arrow on the right sends it.](screenshots/walkthrough/18-voice-message.png)

**It follows Text size.** Settings → General → **Text size** changes the conversation's words as well as every other screen's. A size is tried in the card's preview first, drawn at exactly that size, and changes the app only when **Apply** is pressed. Until 1 October 2026 the chat was drawn in fixed sizes and did not.

![The same conversation with Text size at its largest. The words grow and still wrap; nothing runs off the side.](screenshots/walkthrough/22-text-size-large.png)

![Text size in Settings. Large is being tried in the preview; nothing else has changed until Apply.](screenshots/walkthrough/35-text-size-apply.png)

**The tutorial teaches it.** Both the Guide's walk and the Explorer's have a step that points at a message and asks for a reaction or a reply.

> **NOTE** · If Reply, reactions and the microphone are not there
>
> The church's database has not had the update that brings them (migration `20261001120000`). Nothing is wrong: the conversation keeps its words, photos and live refresh, and the three appear on their own once the update has run. See *When the code is newer than the database* in Part 9.

### Calls

**Off until a Director switches them on** (Admin → Church → **Calls**). Then the conversation's header has a **phone** button beside **Report**: tap it, then **Voice call** or **Video call**. One button rather than two keeps the person's name readable in the bubble, and means a video call never starts from a stray tap. The full rules are in `docs/VIDEO-CALLS.md`; in short:

| Who | May they call? |
| --- | --- |
| A Guide and their own Explorer | Each other, yes |
| An Admin or Executive Director | A Guide in their church, from **Admin → Guides → Call** |
| A Guide | Not a leader. **Ask for a call** in **My Explorers** tells every leader of the church, and one calls back |
| Anybody else | No. Leaders never call Explorers |

**Members under 18** are never in a call unless a Director has recorded their guardian's consent **and** the church has switched on the separate **Also for members under 18**. An Explorer whose birthday was never recorded counts as under 18 for calls, because nothing shows they are an adult.

**What is kept.** A log of who called whom, when, whether it was answered and how long it lasted, which the two people and the church's leaders can read and nobody can delete. Never the call: picture and sound go straight between the two phones and are not recorded. The few lines two phones exchange to find each other carry their network addresses, so only those two people can read them, and they are deleted when the call ends.

**On the call screen**, **Report** is at the top, in words, and **Hang up** at the bottom, never side by side. Escape and a phone's back gesture do not end a call; only Hang up does. Leaving the page does not end it either. The screen says what is kept, and tells a minor that the call is logged.

![A call, in the tutorial. Report at the top, Mute, Camera off and Hang up at the bottom (a real call adds Switch), and what is kept written between them.](screenshots/walkthrough/49-a-call.png)

**A relay.** Two phones on different networks (mobile data and an office Wi-Fi, say) usually need a relay to reach each other. The church's own copy sets one up once, with the `call-credentials` function (`docs/VIDEO-CALLS.md`). Without one, calls connect only where the phones can reach each other directly.

### Meetings

A Guide and an Explorer arrange a time together on the same card, and both see it. Either may propose one: a title, a date and time, and online or in person. The other person confirms it, and either can cancel. Nobody else in the church sees any of it.

**A called-off time stays on the card, marked as off.** It says **Called off** (or **Not this time**, for a proposal somebody could not make), who said so and when, so the other person is not left wondering where it went. It is not counted under *Upcoming appointments* and has no **Join** button or map, here or in the side panel's calendar. Once you have seen it, **Clear from my list** takes it from your own list on that phone or computer; the other person still sees it until its time has passed.

**After a time together, the next one is one tap away.** Once an agreed time has passed, the card asks both people **Did you meet?** When they did, and nothing is arranged, it offers **Same time next week?**, and **Fill it in for me** writes the same day and hour into the form. Nothing is sent until somebody presses the button, and the other person still answers. It goes quiet once something is arranged, or after three weeks.

**The next one is what the card opens on.** It is first and largest, with its day in words: *Tomorrow at 7:00 PM*. **Plan a time** opens the form; **Same time a week on** opens it already filled in.

**Links and places they used before are a history to use, keep or delete.** Above the link box or the place box, **Used before** opens a list of up to four rooms or places the two of them have met in, newest first. Tap one to use it. The **×** beside it deletes it from the list, **Delete all** empties it, and the appointments it came from stay. Leave the list open and it is open next time. This is kept on that phone or computer only, and one used again comes back. It never offers one Explorer's link or place to another: two people sent the same call link could walk in on each other, and a place may be somebody's home.

**An agreed appointment can go on each person's own calendar.** The app's own calendar, in the side panel, always has it. The first time somebody presses **Add to calendar**, it asks where else their appointments should go, and either, both or neither can be ticked: **This phone or computer**, a calendar file made on the device and sent nowhere, with a reminder a day and an hour before; or **Google Calendar**, opened with the appointment filled in, for the person to save. The answer is kept on that device, so after that it is one press; **Choose where** changes it. For a Gmail address it opens that person's own account. The other person's name and the notes are never included. A calendar does not follow the app: when an appointment is called off or moved, the card says to take the old one off, on the device it was added from.

**A Guide's list says who to turn to first, and why.** In **My Explorers**, anybody waiting on the Guide is at the top with one plain reason: a prayer request, a time they suggested, a message, a meeting today or tomorrow, a follow-up that is due, or a time that passed. It is worked out on the Guide's own screen from what they can already read. There is no score, nothing is stored, leaders do not see it, and how often somebody opens the app plays no part in it.

**When nothing has passed between them for a while, the Guide is told, last of all.** After two weeks with no message and no time together, and nothing arranged, the line reads *No word between you here for 2 weeks*; a new pair who have not begun get three days first. The Explorer's page then offers three first sentences. Tapping one writes it in the box for the Guide to change, and nothing is sent. **Already in touch** puts it away for two weeks, for a Guide who phoned or met them; that is kept on that device only and goes at sign-out. The Explorer and the leaders see none of it. The reasons are in [STAYING-IN-TOUCH.md](STAYING-IN-TOUCH.md).

**Before you meet: a minute to read.** On an Explorer's page, under their name, **Before you meet** opens four things for the Guide: **Remember**, their own last private note and what this Explorer asked prayer for; **Ask**, one question about what the Explorer said they would try; **Open together**, the next lesson they have not finished; and **Pray**, a line of Scripture from the King James Version. From **My Explorers** it is already open when the reason beside a name is a meeting. **Put it in the message box** writes the question for the Guide to change, and nothing is sent.

**After you meet, two things are kept.** *What should you remember?* becomes a private note, and *What will they try, and when?* becomes one of the Guide's own follow-ups; next time they are the Remember and the Ask. **We have talked about it** finishes the follow-up. Nothing new is stored: both could already be read by the Guide alone, and the Explorer and the leaders see neither. The page asks Guides to leave out anything the person would not want written down, and to tell a leader the same day if somebody is not safe. Why it is made this way, and what a copy must not add, is in `docs/BEFORE-YOU-MEET.md`.

**When the time comes, a call is one tap.** While the church has calls on, an agreed appointment offers a voice call from an hour before until an hour after: **Call now** for an online one with no link, **Call instead?** for the rest. The same phone button stands beside a Guide's first sentences after a long silence. It is not drawn where the call would be refused, such as an Explorer with no birthday recorded.

**The card is the first thing you reach, on both sides.** A Guide's page for one Explorer opens on **Appointments**, and an Explorer's own screen has the card right after their Guide and the church's notices. Until 30 September 2026 the card sat under the conversation, so arranging a time meant scrolling past the whole thread; the conversation now lives in the **Talk** bubble, and **Message** on either screen opens it. The card has never lived under **Journey**, the one tab the Explorer never sees, and must not: it is a thing the two of them do *together*, not something the Guide does *about* them.

**In person asks where, and will not let you skip it.** Start typing a place and the box suggests where you might mean: places you two have met before first, then places from the map, each with its street, barangay, city and province. Type *jollibee imus* and you see each branch with its own street, so you can tell which one you mean. Tap one and it is pinned: the card says **Meeting here** with the name and address, and **Check it on the map** opens that exact spot before anybody is asked to go there. The other person's **Open in Maps** button opens the same spot in whichever map app they already use.

You can still type an address yourself, for example *Church cafe, 12 Rizal St, Cavite*, or paste a map link someone shared; the list offers **Use "…" as typed**. A place too small to be on the map, or a search that is not answering, never stops two people meeting.

> **NOTE** · What the place search sends
>
> Only the words typed, and the town you last met in rounded to about ten kilometres, go to the map search (Photon, over OpenStreetMap). They go from the church's server, not from the phone, so nobody's name, account or internet address goes with them, and nothing about the search is kept. The privacy notice says the same.

> **NOTE** · A link, never an embedded map
>
> An embedded map needs a Google Maps key, which means a billing account and a key that reaches every browser in the congregation. A link costs nothing, needs no account of ours, and opens the app people already use.

**Online asks for the link, and turns it into a button.** Paste a Zoom, Meet, Teams, Whereby, Jitsi, Messenger or Skype address and the card shows **Join on Zoom**, named after whichever service it recognises, so the person tapping it knows what is about to open. An address it does not recognise still works, and reads **Join the meeting**.

Before this, an online meeting had a title and a time and nowhere to put the address, so the link went into the conversation as a message and slid up out of sight, and the older the meeting, the further up it had gone.

> **CAUTION** · Only http and https become a button
>
> A meeting link is text one member types and another taps, which is the exact shape of an attack. Anything that is not an ordinary web address is shown as plain text and is not tappable, whatever it claims to be.

### The library, and who watches it

**Anybody in the church can put a link or a file in the library and share it.** A Guide and an Explorer both can, without asking a Director first. That freedom is the point: somebody who finds a reading worth passing on should be able to pass it on.

**A file is kept by the church, within the limits the app already had.** Drag it onto the Resources card, or tap **+ Add** and drag it into the box or choose it from the phone. Pictures, PDFs, Word, Excel and PowerPoint files, audio and text, up to 10 MB each; no video (put it on YouTube and add the link). It goes on the shelf under its own name, with nothing to fill in, and can be renamed under *Edit*. Only the person who added it can open it until they send it to somebody, and then that person can too. Nobody else can open it, and that includes the church's leaders. Deleting the resource deletes the file.

**Each resource shows what you can do with it: _Send to …_, _Edit_ and _Delete_.** *Send* opens a small panel with an optional line saying why, the people you walk with (anybody who already has it is ticked), and *Share outside the app* for WhatsApp, a text or anybody without an account. For a file, *Share outside the app* sends the file itself; on a computer that cannot do that, the file is saved so you can attach it. *Delete* asks first and says what goes with it. On something another person added, the red button says *Hide*: it takes the item off your own shelf and leaves it for everybody else. The rare settings sit inside *Edit* under *More options*: whether it shows as a video, music, a PDF, a picture or a document, and (for leadership) putting it on the church shelf. A row shows the site a link goes to (*youtube.com*), or a file's name and size, not a whole address.

**Adding a link asks for the link first.** The name and why it helps (optional) appear once the link is pasted. The app works out from the link whether it is a video, music, a PDF or a picture.

The card says what it is for where it appears: **Resources** in the Office, **Send John something** on one Explorer's page, and **Your resources** in an Explorer's own Study folder, which opens on what was sent to them and their studies before their own.

#### What a Director sees, and what senior leadership sees

Freedom to share is not freedom from oversight, and the oversight is a record afterwards rather than a gate in front of every share.

| You are | You see the record for | You do not see |
| --- | --- | --- |
| A Director | Guides and Explorers in your church | Other Directors, or senior leadership |
| Senior leadership | Directors | Guides and Explorers |

Each rank watches the rank below it and no further down, which is the same shape as the security audit. The record is in **Admin → Security**, under the audit, and shows who added or shared what, with whom, and when. Nothing from a conversation appears in it.

> **IMPORTANT** · The record is kept for 30 days and then deleted
>
> It is there to answer "what happened recently", not to be an archive, and a file of everybody's reading kept forever is a different and worse thing. **If something in it needs to outlast the month, raise a safeguarding report about it.** Those are never deleted, and that is the difference between the two.

#### Stopping somebody

A Director can **block a Guide or an Explorer** from sharing anything. Senior leadership can block a Director. Nobody can block themselves, and nobody can block upward or sideways; the database refuses it rather than the screen hiding a button.

Blocking takes away the library and nothing else. The person keeps their account and their conversation, and can be let back in with one press. It is the right answer for somebody misusing the shelf, and the wrong answer for somebody who needs a safeguarding report or a case.

### Prayer

An Explorer asks for prayer on their own screen, at the foot of it. It goes to the Guide walking with them and to nobody else. There is no audience to choose, and the choice to broadcast one was taken out on purpose.

**The Guide presses "I'm praying" and the Explorer is told.** Not that the request was read, and not the words of it: the Explorer sees *"Your Guide is praying for this"* with the date, on their own copy of the request.

The date is not decoration. "Somebody is praying about my mother" is worth knowing the day of, and an Explorer who wrote something hard and saw nothing change had no way to tell whether anybody had seen it at all.

**It runs both ways.** A Guide can ask the Explorers they walk with to pray for them: from the Prayer folder, choosing each person, or from one Explorer's **Care** tab. Every person asked gets their own copy and sees only their own, so nobody learns who else was asked, and a Guide's request never goes on the church wall. The Explorer finds it at the top of their Prayer folder, with a count on the tab, and presses *"I am praying for this"*; the Guide is told, by name. Only whoever asked can withdraw a request or call it answered: the other side can say they are praying, and nothing else.

**Whoever asked can say God answered.** *God answered this* is under each of their own requests. It moves the request to a list of its own, **Prayers God answered**, and the other side then sees that it was. Nobody is notified by the press. An Explorer is offered **Tell** and their Guide's name, which puts a sentence in the message box for them to finish and send, and **Undo** takes it back. The app never asks whether a prayer was answered: somebody still waiting should not be made to say so.

Each side is told when the other asks, in a notification that never carries the words: a notification becomes a pop-up on a locked phone. And whoever a request was written **to** can report it from the request itself. The words are copied into the report, so a request withdrawn a moment later still reads in the Directors' queue, and every Director is told. The person reported is not.

> **NOTE** · What the notice does not carry
>
> The Explorer's own words are never repeated back to them in the notice, and nothing about the request leaves the two of them. If the person pressing the button is the person who asked, nothing is sent at all: nobody is notified about themselves.

A Guide's own screen puts the requests waiting for them at the top, before the roster, with a mark on each Explorer who has one open. The mark clears when they press it, which is what keeps it worth reading instead of becoming permanent furniture.

### Lesson studies

A Guide writes their own, in one form. Tap **+ New series**, give it a name, and write the studies underneath it: a title and the study for each, **+ Add another study** for the next, and handouts dragged into the box beside each study (or chosen from the phone). Then tap **Save and share** to put it on the church's shelf, or **Save as a draft** to finish later; a draft is only yours to see. A study left without a title is called *Study 1*, *Study 2* and so on. Anybody in the church can then open the series, read the studies and open the files.

**Simple or Advanced.** Every form for writing a study has a **Simple · Advanced** switch at the top, and it starts on **Simple**: the name, the studies, their handouts and drawings, and Save. **Advanced** adds the topic that groups the series on the shelf, the line shown under its name, and **Formatting tips** for bold or slanted text. The choice is remembered on that phone or computer, and switching back to Simple never throws away anything already typed.

**Draw a picture.** Under the handouts of every study being written is **Draw a picture**, which opens a drawing board (Excalidraw) over the whole screen: boxes, arrows, lines, a pencil and words in a hand-drawn style. **Save drawing** puts it on the study as a picture, which everybody reading the study sees under the words and can open full size. Whoever drew it can press **Change drawing** to carry on with the same shapes, or **Remove**. Leaving the board with changes that were not saved asks first. A drawing is kept like a handout, in the church's own storage, up to the same 10 MB. Photos cannot be put inside a drawing: add a photo as a handout instead, where it loses its location before it is sent.

**The shelf opens on the studies, not on a form.** A series row is just its name; tap it to open it. Inside, the next study not yet read is open and marked **Next**, and the others are their titles, one tap from open. Each study has **Mark as read**, and for writers **Edit this study**, which is also where you drag in more handouts or delete the study. Removing a handout deletes the file too. **+ Add a study** at the foot of a series takes its handouts in the same step. **Rename**, **Share with the church** / **Hide from the church** and **Delete series** sit at the foot of an open series. Deleting a series or a study asks first and says what it takes with it: until 25 September 2026 deleting a series, with every study in it, was one tap on a red word beside *Rename*.

On one Explorer's **Lessons** tab a Guide sees the studies the way that Explorer does, with how far they have read; writing and changing studies is in the Office, one tap away.

**Study this** is on every lesson, for everybody who can read it. It opens the lesson on a page of the reader's own Study Room, filed in a folder called *Lessons*, with open questions under it. An Explorer is asked what stood out, what it teaches them about God, the lesson in their own words, one thing to do this week and what to ask their Guide. A Guide, Director or Executive Director gets a page for preparing instead: the one thing they hope the person sees, questions to ask, and what they may be asked. Pressing it again opens the same page. The page is private to its owner like every other page of the room, and the lesson goes on it as plain words, so handouts and drawings stay with the lesson.

**Listen** is on every lesson. The device reads the lesson aloud and shows the words it is saying, with **Pause**, **Go on**, **Stop** and **Slower**. It uses only a voice installed on the device, never one that sends the words away to be spoken. When there is no such voice for the language of the lesson, it says so; a voice can usually be added in the device's own settings, under text to speech. Android phones and tablets do not show the button: there the browser calls every voice local, although the phone's speech engine may use one that is online, so the promise could not be kept. Whether a device has a Filipino voice depends on the device. Handouts are not read aloud, and leaving the page stops the reading.

**How you are kept safe** (`/safety`) is a page anybody can open without signing in: what the app does to protect people, what they can do themselves, and what no app can promise. It is linked from the front page, the sign-in page, the questions and Search. For a church board there is a one-page guide in the project's documents, *Security, on one page, for the people who answer for it*.

**Make it a lesson** is on every page of the Study Room for those who may write studies. It takes the page's words to the New series form as Study 1. Nothing is saved or shared until they press **Save and share** or **Save as a draft**. Pictures and tables stay on the page, and the form says so when there were any. The sample church does not have this button, because its lessons come from a fixed list.

Directors keep the same control over everything, which is what running the church means. A Guide may edit and delete only what they wrote.

**This works on a phone, and for a while it did not.** The writing desk is in the Office, the Office was only ever linked from the left column, and the left column does not exist below the width of a laptop. So a Guide on a phone or an iPad held upright could read studies but never write one, with nothing on screen to suggest the room existed. Three rooms were in that state (Office, Publish and Cases) and the fix was to put them in the header row that a phone had at the time. Since 30 September 2026 every screen size steers by the bar at the bottom instead, and its **Menu** is the one list of rooms, so there is no second list for a room to be missing from.

### Blog and Announcements, in Home

**Writing lives in Home, beside what has been written.** Home has a **Blog** folder and, for Guides and leadership, an **Announcements** folder. There is no Publish room any more; an old link to it opens Home's Blog folder.

**Write a post, from the screen Home opens on.** Home opens on its Notices, and near the top is one row, **Write a post** ("Something to share with your church?"). The whole row is the button. It opens the Blog folder with the cursor already in **Title**. Whether the keyboard rises by itself is the phone's decision; an iPhone usually waits for a tap on the box.

**Blog.** The writing box is always open, with nothing to press first and nothing to close it with: a title, the post and **Publish**, which goes to everybody in the church with your name on it. When it has gone the box says so ("Published. Everyone in the church can read it now.") and empties for the next one. **Advanced settings** sits under Publish, so nobody has to read past it to finish a post: tick it to choose who sees it (only the people you walk with, or people you pick) or to **Save as draft**. Below the box are your own posts and then everything the church has written.

![Home opens with Write a post near the top. The whole row is the button.](screenshots/walkthrough/38-home-write.png)

**Announcements.** A title, the words and **Pin it**, and the notice sits at the top of everybody's Home. Tick **Advanced settings** to add when it happens ("This Sabbath, 9:00 AM"). Below are the ones you have pinned already. An Explorer has no Announcements folder: notices are pinned by Guides and leadership, and what an Explorer wants to say goes in their blog, which everybody reads too.

**Taking a notice down happens on Home**, in the notice itself: tap it, and its writer or anybody in leadership sees **Take down** and **Delete** at the foot. A notice that is down is no longer on Home, so **Put back up** is in the Announcements folder, beside it in the list of ones you have pinned (which also has Take down and Delete).

### Questions people ask

**Anybody can read them, signed in or not**, at `/faq`: the front door, the sign-in screen and the invitation page all link there, so somebody holding an invitation can find out what they are joining, and who can see what, before they join. Signed in, the same answers are in **Settings**, under **Help**. Fifty-seven questions in eight groups: about the app, joining and signing in, your Guide and your conversation, your information and the law, using the app, for Guides, for Directors, and trying it out.

**Search narrows the list** and says how many matched, and when three or fewer are left their answers are already open. A link to one answer, such as `/faq#faq-sign-out`, opens that answer, so a Director can send somebody straight to it.

**One file holds every answer**, `lib/faq.ts`. A church that changes how its copy works (a different limit, a rule of its own) changes the answer there too, and both places follow. The answers about what the app is and who looks after it are the invitation e-mail's own sentences, and the limits on a post are read from the code that enforces them, so those cannot drift; everything else is a promise, and `tests/data-protection.mjs` holds the ones about privacy to what the privacy notice says.

### Home is a billboard

**Home opens on two rows you swipe sideways**, straight under the church's name: **📌 Announcements**, then **✍️ From the blog**. Each card is most of the screen's width, so the edge of the next one says there is more. On a computer, two arrows beside each heading move the row, because a mouse has no sideways swipe.

**A card is its picture first.** A post with a photo shows the photo; one with a short clip shows its first frame; one with a YouTube or Facebook link shows a play button. A row where nothing has a picture stays short, each card its words with its emoji beside them, so a few notices do not push the blog's pictures off a phone's first screen.

**Tap a card and it opens whole**, in a sheet over Home: every photo, the clip or the video, and all the writing, with who wrote it and when. Close it with the cross, the Escape key, or a tap outside it. Opening a post from Home counts as reading it, the same as opening the Blog folder, so its writer's reader count goes up by one person, never by name.

**What is on it.** Announcements that are up, newest first. The blog row is the twelve newest posts you may read, with any a Director has pinned at the front (marked **Start here**), by the same rule as the Blog folder: a draft is never there, and a post addressed to named people reaches only them. **All posts** beside the heading opens the Blog folder. Somebody who can pin notices sees **Write one** beside Announcements, and when nothing is pinned the row tells them where to write the first; everybody else sees no row at all on an empty day.

**The banner is shorter on a phone.** The church's name and its counts stay; the sentence about the board waits for a wider screen. That is what lets both rows start on the first screen of a phone.

**Photos and a short video.** Under the post you are writing, **Add photos** takes up to ten pictures and **Add a short video** one clip of about a minute (50 MB at most). Each photo is made smaller and loses the place it was taken before it is kept; a video that is too long is refused with what to do instead: put a YouTube or Facebook link in the post, which plays inside it. Take one off with the cross on its corner. In the sample church they are kept on your own device. In a church's own app they need the church's database change for post photos; until it is applied, a link to a video still plays.

**Share**, on an open post or notice, sends its title and a link, through the phone's own share sheet or by copying it. It never sends the words or the photos, and the link opens only for somebody signed in to that church who may read the post, so passing it on cannot carry a member's writing outside the church. A link opens the post straight away.

**The sample church** has two posts for the whole church and one from the sample Guide with pictures drawn for the app, so the billboard has something on it the first time anybody opens it. They are drawings, not photographs of anybody.

![Write a post, on a phone, after the tap on Home: the cursor in Title, Publish, and Advanced settings under it.](screenshots/walkthrough/34-home-blog.png)

### Church & Mission Updates

**News from the world church, under the church's own rows.** It opens on
**Good News**: the newest stories, each with its own photo, one at a time.
Tap a story to read it on the organisation's own site. **Choose** picks which
organisations you follow, from the General Conference and its divisions to
ADRA and Adventist World Radio. Nothing about you is sent to them; the app
fetches their public news and shows it.

### Discover: the apps your church recommends

**Discover is for apps only**: study sites and tools the church recommends,
each a card with its picture. Church and mission news is never here; that is
what Church & Mission Updates is for.

- **Add to Pocket** keeps an app in your Pocket, one tap away.
- **×** skips a card. A skipped card stays away on that phone or computer.
- **Admins and Executive Directors** add an app with **+ Add an app**: its
  name, its address and, if you like, a line about it. Only an `https://`
  address is accepted, and a social media feed is refused. **Take off
  Discover for everybody**, under a card, removes it. Nobody else can add,
  change or remove them.


### Keep our Hope Hub running: members' gifts

Each church pays for its own copy of the app: on the standard plan, Supabase Pro, about **₱1,710 a month** ($25 plus 12% GST). Members can give toward it the way they give toward anything else in the church, and the app shows how close each month is. **No money passes through the app.**

**It is optional, and off until your church switches it on.** A church that pays for its hub another way never sees any of this. Whoever looks after the church's Supabase project switches it on once, in the SQL editor:

```sql
insert into public.app_settings (key, value) values ('HUB_GIVING', 'on')
on conflict (key) do update set value = excluded.value, updated_at = now();
```

Delete that row to switch it off again. Everything set up and recorded stays, and comes back when it is switched on.

**What members see.** Under the notices on Home, a card: **💛 Keep our Hope Hub running**, with what it pays for, the month's goal and how much has been given ("October 2026: ₱1,250 of ₱1,710"), and how to give: the church's GCash name and number, its GCash QR code, and its bank account. **Copy** puts a number on the clipboard. Nobody sees who gave or how much anybody gave.

**Setting it up (Directors).** Settings, **💛 Giving**. Type the monthly goal, one line on what it pays for, and the church's own GCash and bank details (use the church's accounts, not a person's), add a picture of the GCash QR code if you have one, and press **Save**. Until you do, Home shows Directors a card that points here, and shows everybody else nothing.

**Treasurers.** In the same folder, a Director names one or more treasurers from the church's members, and can remove them again. Only a treasurer records gifts and sees each one.

**Recording a gift (treasurers).** Settings, **💛 Giving**, **Record a gift**: the amount, the day it reached the church, how it came (GCash, Maya, bank transfer, cash, other) and an optional note such as the GCash reference. The month's total on everybody's card updates. **Take back** removes a gift recorded by mistake; **← Earlier** shows past months. The app keeps no giver's name: receipts and names stay in the church's own books.

**A month is a calendar month, in Philippine time.** A short month is covered from the church's budget like any other bill. Before collecting, ask the church board to approve the app's cost as a line in the church budget, so the treasurer may receive gifts for it.

**The database change.** Giving needs `20261026120000_a_hub_is_kept_running_by_gifts` and `20261026200000_giving_is_a_choice`, then the switch above. Until all three, the card and the folder are simply not there.
### Announcements

A notice pinned where the church will see it: an icon, a title, a line of detail, and a free-text when, because "This Sabbath, 9:00 AM" and "Every evening this week" are what a church actually writes and neither is a date. Notices come down by being taken down, not by a clock nobody set.

**Guides and church leaders can write one.** Guides were left out at first, which meant a Guide arranging something for the five people they walk with had nowhere to pin it and sent the same message five times.

**Explorers cannot.** A notice sits above everybody's church screen, and pinning something there is an act of leading rather than of speaking. An Explorer with something to say to the church has Community Blogs, which is exactly that and does not sit above everyone else's.

**Every notice goes to the whole church, and there is no audience to choose.** A private option existed briefly and was taken out: a notice only part of the congregation can see is not a notice, and having the setting invites somebody to use it. The screen says so above the Post button, so nobody writes one assuming it will reach fewer people. Anything meant for fewer people belongs in a message or in Community Blogs.

**Anybody in leadership can take down any notice, and an author can take down their own.** A pinned notice reaches the whole church, and anything that reaches the whole church needs an off switch that does not depend on the person who wrote it being available.

**Where a notice appears depends on whose screen it is**, because the two jobs are different:

- **Guides and church leaders** see notices first, under the greeting. Their job is the church, and a Guide in particular carries the notices onward to the people they walk with.
- **An Explorer** sees them after their Guide's card and before **Message** and their appointments. An Explorer opening their journey is looking for their person, not for the church; putting the church's notices above that answered a question they had not asked.

Nothing is drawn at all when nothing is pinned, so an ordinary day costs no space on any screen.

### Community Blogs

**Anybody approved in the church can write a post.** Explorers, Guides and church leaders all write from **Write a post** on Home, or Home's **Blog** folder. There was a time when only Guides and leaders could, and an Explorer who tried was shown an error from the database.

Three audiences, and the choice is made before publishing.

| Audience | Who reads it |
| --- | --- |
| **Everyone in the church** | Every approved member of your church. It appears in Community Blogs. |
| **Only the people I walk with** | For a Guide, their Explorers. For an Explorer, their Guide. |
| **Only the people I choose** | The people named on it, and nobody else. It only appears when there is somebody to choose. |

A post stays private until it is published, and **Make private** takes it back off without losing it.

> **CAUTION** · A church-wide post is signed
>
> Choosing **Everyone in the church** puts your name and your role on it, and the screen says so before you press publish. That is on purpose: a blog everyone reads where some posts are signed and others are anonymous is one nobody can hold to account. The narrower audiences follow the app's ordinary rule, which does not name an Explorer's role to people who have no reason to know it.

**Community Blogs** is in Home's **Blog** folder, under the writing box, and in the **Church** folder of a Guide's or an Explorer's own screen, newest first. It is deliberately never the first thing anybody sees: Home opens on its Notices, with a way to write near the top and what everybody has written one folder away, because what a person came there to do belongs above what everybody else has written.

It draws nothing at all when nobody has published, rather than leaving an empty card on the screen.

Past three posts it gets a scroll bar of its own instead of growing down the page, and **Hide** folds it away entirely. Both are remembered on that device, so somebody who would rather not read the blogs shuts them once rather than scrolling past them every time. Folded, the heading still says how many posts are waiting, because a shut panel with no count looks like an empty one and nobody opens it again.

On an Explorer's **My Journey**, the first thing on the screen is their Guide's name. The whole design says the journey is a relationship, and an Explorer opening that screen is looking for their person.

**Church leaders can delete any post in their church.** That is not tidying up; it is the reason an audience open to every member is safe to have at all. A church-wide megaphone with no way to switch it off is a problem waiting for a Sabbath morning. Anybody can always delete their own.

### The Guild Room

**A guild is a named group inside the church**, made by a Director: a Bible-study cohort, a campus, a language, a Sabbath afternoon team. A pairing is one Guide and one Explorer, which is the right shape for discipleship and the wrong shape for everything a church does in groups. Only Guides and Explorers are put into one; Directors run guilds rather than belonging to them.

Everybody in the church can see that a guild called *Palawan Campus* exists. **Who is in it is visible to Guides and leadership only**, because handing an Explorer a list of the other Explorers would turn a set of private relationships into a public roster of everybody being discipled here.

The **Guild Room** is that group's shared board: Guides and the Explorers in it, together. Four kinds of thing go on it: an **encouragement**, a **study note**, a **prayer**, or a way the guild can **care** for somebody. Anyone in the guild can say *Amen* to a post.

**It shows no names.** A post is signed *You*, *A Guide*, or *A fellow Explorer*, and nothing else. The board never publishes who is in the guild, which is what makes the room worth having: a group can talk without it becoming a roster of everybody's Explorers.

**The board updates on its own.** A post or an *Amen* from anybody in the guild appears on everyone else's screen within a second or two, with no refresh. This was the last room in the app that still needed one, and it was left until last because the obvious way to do it would have broken the paragraph above: making the posts readable by the browser would have handed over who wrote each one, which is precisely what the room exists not to do. Instead the app watches a separate signal that records only *that this guild's wall changed* — no author, no words, nothing about a person — and then re-asks for the board through the same route as always, labels and all. **Nothing about how little you are told changed; only how quickly you are told it.**

**Church leaders are not in it.** A group talking honestly is what the room is for, and a Director reading over their shoulder is a different product. Guild membership itself is still managed by a Director, from the Church room.

**Anybody can report a post, and a Director can take it down.** That is the one way leadership sees into the room, and it opens only when somebody reports something:

- **Report this post** sits under every post that is not your own. It does not ask who wrote it, because you do not know and should not be told. The app works that out on its own and never shows you the name.
- The report lands in the same **Safeguarding** queue as everything else, and every Director is notified.
- **What the post said is copied into the report.** If the person who wrote it deletes it afterwards, which is exactly what somebody who has just been reported does, the Director still reads the words.
- A Director can **delete the post**, and that removal is written into the security audit before the post goes, so it cannot be lost.

> **CAUTION** · This room shipped without any of that
>
> For a day the board had no way to report a post, no way for a Director to see in, and nobody but the author could delete anything. Explorers are in these guilds and some Explorers are children. Every other place in Beacon where one person can be hurt by another has the same three things on the same screen: a way to report it, somebody whose job it is to look, and a record that outlives the person it describes. **Apply that test to any new room before it ships, not after.**

### Undoing a step

Advance stage is one tap, and taps go wrong. **Undo, step back** sits beside it and puts an Explorer back a level. It asks first, and it is recorded as a correction rather than erased, so the history stays honest. The Explorer is never shown their stage either way, so a correction is invisible to the person it is about.

### Numbers a Guide can see

The screen a Guide lands on opens with their own figures: how many Explorers they have, how many have **graduated**, how many are still walking, and the breakdown by level. Above that sits whatever is waiting today, which is usually short: prayer requests, and the next meeting with a name and a day.

![A Guide's home on a phone: how many people they walk with, what needs them today, and how many are at each stage.](screenshots/walkthrough/08-guide-desk.png)

**Graduated** means reached Commission: walked the whole journey and now sent to walk with somebody else. It is the number the whole design exists to produce.

### Rooms and subrooms

**A room is a folder, and a subroom is a folder inside it.** Open a room and a drop-down at the top names the subroom you are in; tap it to see them all, and tap one to go in. Nothing else is drawn, so there is nothing to scroll past.

![The drop-down open on an Explorer's own screen. Closed, it says which folder you are in and that it is 1 of 4; open, it lists them all.](screenshots/walkthrough/20-subrooms.png)

Six rooms work this way now. Measured on a phone, with the sample church in them:

| Room | Was | Now |
| --- | --- | --- |
| **The Library** | 11 screens of scrolling | 3 folders: Browse, Featured, On this device. On a phone (6 October 2026) a title instead of a banner and one row of filter chips: Browse went from 5.6 screens to 3.6, and the first resource is on the first screen |
| **Settings** | 7 screens | 4 or 5 folders: General (installing, alerts, language, text size, look, the source code), Password, Admin Reports, Church for leadership, Help. The sample church has General, Help and, for leadership, Church |
| **My Journey**, an Explorer's own screen | 7 screens | 4 folders: My Guide, Study, Church, Prayer |
| **The Church** | 5 screens | 3 folders: Notices, Community Blogs, The numbers |
| **My Explorers**, a Guide's home | 4 screens | 4 folders: My Explorers, Follow-ups, Prayer, Church |
| **The Office** | 3 screens, and nine cards | 5 or 6 folders, below |

Admin Reports, the Guild Room, Mail and Profile are left alone. They are one or two screens and mostly one thing (Admin Reports keeps its own shelves and tabs inside a case); a list of choices above a single card is furniture, not navigation.

### The Office

Guides and church leaders have an **Office**, in the Menu on every screen. It holds the work: the numbers, the progress report, the downloads, the studies you write, the Sabbath program, evangelistic meetings and the shelf you stock. Its subrooms are:

| A Guide's subrooms | A Director's subrooms |
| --- | --- |
| Lesson studies, Sabbath program, Evangelistic meetings, Resources, Guides' room, Put a name forward, Reports, Numbers | Numbers, Reports, Lesson studies, Sabbath program, Evangelistic meetings, Library, Pairing requests, Guides' room |

![The Office in the sample church, open on Numbers. The sample has five of these folders, Numbers, Lesson studies, the Sabbath program, Evangelistic meetings and Reports; a church's own Office has the full set above.](screenshots/walkthrough/11-office.png)

Three things about it are worth knowing:

- **It opens where your work is.** A Guide lands on Lesson studies, because writing is what a Guide comes here to do. A Director lands on the numbers.
- **It remembers where you were.** Somebody who lives in Lesson studies lands there tomorrow, and a Director's habit is their own rather than everybody's.
- **A link still beats the habit.** *Guides asking to pair* on the desk opens the Office already on Pairing requests, whichever subroom you were last in. Being sent to the right room and left to find the shelf is the same as not being sent.

The count beside **Pairing requests** is how many Guides are waiting on an answer. Without it a Director has to open the subroom to find out whether there is anything in it, which is the scrolling problem again with a tap on top.

> **NOTE** · Why this room needed it most
>
> It held nine panels down one page. A Guide who came here to write a study passed their numbers, the shelf, two pairing cards and a recommendation form on the way, every single time, and on a phone that is most of a minute of thumb. The Director's screen has worked in rooms since it was split up; the Office simply never got the same treatment, and neither had anywhere else.

> **NOTE** · Two things that did not move
>
> **An Explorer's way out of a conversation is on the same screen as the conversation.** The conversation is in the **Talk** bubble, and **Report** is in the bubble's own header, in words, at the top, far from Send, on both sides of every pairing.
>
> **A Guide still sees the church's notices before choosing a folder.** They sit above the row, not inside one, because a Guide carries the notices onward to the people they walk with and was told to see them first.

The split is by kind of work rather than by rank. A roster, a conversation, a case is about a person, and lives on that person's screen. Numbers, exports, writing and stocking a shelf are office work, and live here. Before this, a Guide's roster carried study-writing, library-stocking and a blog desk underneath the list of five people they walk with, and a Director's analytics sat three clicks inside an admin tab. The people screens were four screens long and the tools were hard to find.

Follow-ups and prayer requests stayed on the Guide's roster, because they are about the people on it.

**Explorers do not have this room**, and not because anything is hidden from them. None of it is theirs to do: no roster to report on, no shelf to stock, nobody to write studies for. A room that would be empty for them tells them they are missing something.

#### The progress report

**How the Explorers you walk with are moving, for a month or a quarter, and who needs you this week.** It is in the Office under **Reports**, for Guides and church leaders. Asked for on 2 October 2026.

![The progress report on a Guide's phone: the period, then the totals for October, each a number and what it counts.](screenshots/walkthrough/31-progress-report.png)

**Its shape is the one Adventist churches already keep.** A Sabbath School class record is kept by the quarter, and a Bible worker's report by the month: Bible studies given, visits, decisions, baptisms, and a space to write what happened. So **Period** offers this month, last month, this quarter and last quarter (the calendar's quarters, as Sabbath School's are), and the report counts the same kinds of things in this app's own terms:

| On a Bible worker's report | In this report | Counted from |
| --- | --- | --- |
| Interests | **Explorers walked with**, and **New this period** | The pairings |
| Progress | **Steps forward**: stages reached in the period | The journey's history |
| Decisions | **Decisions**: Explorers who reached Call, the point of decision | The journey's history |
| Sent out | **Sent to disciple**: Explorers who reached Commission | The journey's history |
| Bible studies given | **Bible studies held**: meetings confirmed or done, and already past | Meetings |
| Lessons studied | **Lessons finished**, of those sent | Lesson studies sent |
| Visits | **Follow-ups done** | The Guide's own follow-ups |

**Steps forward count where somebody ended up, not every move.** The report compares the stage each Explorer was at when the period began with the stage at its end, so a stage undone and done again is counted once.

**Each Explorer** is listed with their stage, since when, what the period held and what is coming. **Needs attention** is the point of a progress report, so it is said in words and never by colour alone: paused; no Bible study yet, two weeks after pairing; no Bible study for over 30 days; a follow-up overdue; or at one stage for 90 days or more (not Commission, where the journey arrives). Whoever needs attention is listed first.

![Each Explorer: John Reyes at Connect, with a follow-up overdue, and Grace Lim at Care.](screenshots/walkthrough/32-progress-explorers.png)

**Each person's report is what the database already let them read.** A Guide's is their own Explorers, in full. A church leader's is every Explorer in the church, by stage and by Guide, from the stage and its history only: meetings, lessons and follow-ups stay between each Guide and Explorer, so they are in that Guide's report and not in leadership's, and the screen says so rather than showing zeros. No rule was changed or widened for it.

**Your notes for this report** is a box for what numbers miss: an answered prayer, a family that came along. It is kept on the device, per account and per period, and goes into the Word file and the text and nowhere else. **Download Word file** gives `Progress-report-2026-10.docx` (or `Progress-report-2026-Q4.docx` for a quarter), and **Copy as text** the same for a message. The report keeps up: a stage moved or a study confirmed elsewhere changes it while it is open.

For leadership, **Reports** also keeps the board report and the downloads, as before.

#### The Sabbath program

**Plan a Sabbath's order of service, then send it where people will read it: a Word file, a picture, text for a group chat, or a post your Explorers find on This Sabbath.** It is the **Sabbath program** folder in the Office, beside Lesson studies, for Guides and church leaders. Asked for on 2 October 2026, and widened the same day.

![The Sabbath program on a phone: the parts of the day, each line saying what happens, which hymn or passage, and who leads it.](screenshots/walkthrough/24-sabbath-program.png)

**A new program starts from the whole day**, for the coming Sabbath: Sabbath School, the Divine Service, the afternoon program (AY) and sunset vespers, each with the parts a Sabbath usually has (song service, opening hymn and prayer, mission story, sermon, benediction and the rest). Every line is three boxes: what happens, the details (which hymn, which passage, which title) and who leads it. Rename, add or remove anything. **Arrange lines**, under a part, shows arrows to move a line and a button to take it out; **Done** puts them away again, so the boxes keep the whole width of a phone while you type. One part of the day is open at a time. A part with nothing in it and no time is left off what gets printed.

**It says what is left to arrange.** Under the date, "16 lines still need someone to lead it" counts every line that names a part but nobody to lead it, and each program in the list says the same in short ("3 still to fill", or "everyone named"). It is the question a coordinator asks on a Friday.

**No hymn titles come with it.** Every church has its own hymnal; type the number and title you sing.

| Button | What it gives you |
| --- | --- |
| **Download Word file** | A .docx named for its Sabbath, such as `Sabbath-program-2026-10-03.docx`. It opens in Word, in Pages, and in Google Docs: upload it to Google Drive, or open it from the Google Docs app on a phone. |
| **Download picture** | A picture of the program (a PNG 1080 pixels wide, as tall as the program needs) for a group chat, a phone's gallery or Canva. It is drawn on the phone itself, so it works with no signal. |
| **Share the picture** | The picture, straight into Messenger, Viber, Drive or email through the phone's own share sheet. Shown only where the browser can share a file, which is most phones and few computers. |
| **Copy as text** | The program as plain text, ready to paste into a group chat. |
| **Post it** | Under **Share in the app**: the program as a post for the people you walk with, or for the whole church. See below. |
| **Reuse next week** | A copy for the following Sabbath with every part and name kept, because most weeks change only who does what. |
| **Add to calendar** | A calendar file with each part of the day that has a start time as its own event. See *Folders, calendars and every device*, below. |

##### Sharing it with Explorers: This Sabbath

**Share in the app**, under the program, makes it a post. Choose **Who sees it**: **The people I walk with**, which is where a Guide's share goes unless they choose otherwise and which includes anybody paired with them later, or **Everyone in the church**, where a church leader's goes, and which also puts it on the church home screen like any post for the whole church. Press **Post it**.

**It is an ordinary post, with your name on it, read by the rules every post follows.** So an Explorer a Guide does not walk with does not see that Guide's program, and nobody outside the church sees any of it. To take one down, open **Publish**, where the posts you have made are listed. Posting needs a signal; with none, the button says so and nothing typed is lost.

![This Sabbath on an Explorer's phone: the church, the date, the theme and a detail of the church's own, then Sabbath School with who leads each part.](screenshots/walkthrough/27-this-sabbath.png)

**Explorers find it on This Sabbath**, in the Menu. Guides and leadership have it too, with their own programs under the shared ones. The coming Sabbath's program is at the top with **Shared by** and the sender's name; earlier ones fold away under **Other Sabbaths**. It is shown as plain text and never as a web page, because it is something a person typed.

**It opens with no signal.** Each program shared with somebody is kept on their phone, the most recent 20, and the page itself is saved for offline use. Once they have opened This Sabbath with a signal after the program was posted, it opens in a church hall with none.

##### Advanced settings

Tick **Advanced settings**, above the list. The choice is remembered for that account on that device. Simple is the default, because most weeks need nothing more than names.

![Advanced settings on a phone: each line has its minutes, the time it starts, and a note for the platform.](screenshots/walkthrough/25-sabbath-advanced.png)

- **Minutes and start times.** Give a part of the day its start time and each line its minutes, and every line shows when it starts ("starts 9:20 AM"). If a part runs past the start of the next, the program says so in amber: "Sabbath School runs 20 minutes into Divine Service."
- **A note for the platform.** Each line can carry a note for whoever leads it, such as "Pianist plays the first verse through". Under **Take it away**, **Which copy** chooses between **For the congregation**, without times or notes, and **For the platform, with times and notes**, a Word file ending `-platform.docx` with a column for each line's start time and the notes under their lines. **The picture and anything posted are always the congregation's copy**, so a note never leaves the device that way.
- **Details of your own.** For anything the standard boxes do not cover: press **Add a detail**, give it a name ("Deacons on duty", "Offering for", "Flowers given by") and write what it says. Every detail with something written prints under the theme on every copy, the picture and the post included; one left empty is left off. Up to twelve.
- **Your own templates.** **Save as a template** keeps the parts, their times and minutes, and the names of your details, under a name such as "Communion Sabbath". **New program** then asks what to start from: **The standard Sabbath**, one of yours, or **A blank page**. A template never keeps who leads what, the hymns and passages, the notes, or what a detail said: they belong to one Sabbath. Up to ten.
- **Reminders.** Lists everybody named in the program with what they are doing and when. **Copy reminder** gives a message ready to paste to that person: "Hi Grace Lim. A reminder for Sabbath, October 3, 2026 at Grace SDA Church:" and their parts. The app sends nothing itself.

![Details of your own: a name, what it says, and Add a detail for another.](screenshots/walkthrough/26-sabbath-own-details.png)

##### Designing it in Canva, for free

**A free Canva account is enough, and the app never talks to Canva.** In Canva choose **Upload** and add the picture or the Word file, then design from it. There is no account to connect, no key to keep and nothing to pay, and the privacy notice gains no new company. `docs/SABBATH-PROGRAM-RESEARCH.md` gives the reasoning, the three open-source tools the ideas came from and their licences. One thing in it is unconfirmed: that Canva's free plan imports Word files was read from search results quoting Canva's help page, because the page itself could not be reached from where this was built. Try it once before telling a church it works.

**Kept on this device first, and with your account.** A program is saved as it is typed, in the browser on the phone or computer where it was made, so it works with no signal. In a church's own app whose database has the account copy, it then follows its maker to every device they sign in on (see *Folders, calendars and every device*, below). Nobody else reads it until somebody posts it or takes a file away. Each account keeps its own list: a second leader on a shared office computer starts with their own, not the first one's names.

> **CAUTION** · Where the device is all there is
>
> In the sample church, and on a database that has not had migration `20261002150000`, a program made on a phone is not on the laptop, and clearing the browser's site data or closing a private window deletes the programs in it. With the account copy, the next sign-in brings them back. Either way two leaders do not see each other's drafts: they post it or pass the file round, the way churches already pass a program round. If the browser refuses to save at all, the screen says so in red.

#### Evangelistic meetings

**A series of meetings, shaped the church's own way.** It is the **Evangelistic meetings** folder in the Office, beside the Sabbath program, for Guides and church leaders. Asked for on 2 October 2026.

**Where the Sabbath program has a fixed shape, this has none.** It has four freedoms:

- **Blocks.** The series as a whole, and each night, is a list of blocks in any order: a list, a paragraph, a checklist. **Add a block** offers six, and three of them are lists with their columns already named: **A program** (time, what happens, who), **A team** (role and name), **A schedule** (date, time, what). **Arrange blocks** moves or removes them; a block is removed only after a second tap.
- **A list's own columns.** One to six, named anything: "Time, What happens, Who, Song", or "Village, Bible worker, Visits". Each list's **Columns** opens to rename, move, add or take one out. Taking out a column that has words in it asks first, because what it says on every line goes with it. On a phone each line is its boxes one under another; wider, they sit side by side under the column names.
- **Many nights.** Each night has its own date, start and end time, topic and blocks, and opens on its own so a week of meetings is not one long scroll. **Copy to a new night** adds a copy at the end of the series, on the day after its last night, with the same blocks and names and the topic left to choose. **Add a night** adds an empty one; **Remove this night** asks first.
- **Its own look**, for the Word file and the picture: one of eight colours or **your own colour**, a heading face (**Classic**, **Clean** or **Friendly**: Georgia, Arial and Verdana, which every computer already has, so nothing is fetched or licensed), and the name **Centred** or **On the left**. A colour too pale to read as words draws the lines only, and the words stay dark; the screen says so.

![Evangelistic meetings on a phone: night 1, 5:30 to 9:00 PM, opening on Children's time, whose third column, Materials, the Guide added herself.](screenshots/walkthrough/28-evangelistic-meetings.png)

**Nobody has to start from nothing.** The plan follows how many churches run a series of meetings: team work, a night in parts, and snacks afterwards. **New meetings** asks for the first night and how many nights, then offers:

| Choice | What it gives |
| --- | --- |
| **Start with a plan** | A night for each day, from 5:30 to 9:00 PM, in four parts: **Children's time, 5:30 to 6:30 PM** (songs, Bible story, craft making), **Health time, 6:30 to 7:30 PM** (a health lecture), **Bible study, 7:30 to 8:30 PM** (a discussion or sermon on a Bible truth) and **Snacks**. Each part is a list of what happens and who, ready for a column of your own. For the whole series: a paragraph about the meetings, the team (children's time, songs, Bible story, craft making, health lecture, Bible study, snacks, welcome, prayer team, sound and projector, with names to fill), and a checklist of what to get ready, craft materials and snacks included. Every part of it can be renamed, moved or taken out. |
| **Start blank** | One night and nothing on it. |

![Its look: eight colours and one of your own, three heading faces, and where the name sits, with a preview.](screenshots/walkthrough/29-meeting-look.png)

**A block can be the team's only.** Planning a campaign means writing things down that are not for the public: what is still to do, who drives whom. Tick **Team only** on any block and it is in the team's copy of the Word file and nowhere else. A checklist starts that way. The picture and every post are always **what is shared**, so a team-only block never leaves the device by the app's hand.

**Taking it away**, under **Take it away**:

- **What**: **The whole series**, or one night. The whole series is every night in full in the Word file, and the series with its nights at a glance in the picture, the text and a post.
- **Which copy**: **What is shared**, or **Everything, for the team** (Word file and text only).
- **Download Word file**, **Download picture**, **Share the picture** (phones), **Copy as text**. Canva's free Upload takes the picture or the Word file, as for the Sabbath program.
- **Add to calendar** and, for one night, **Google Calendar**: see below.
- **Share in the app**: **Post it** posts what is chosen under What, to **The people I walk with** (a Guide's default) or **Everyone in the church** (a leader's), as an ordinary post with the sender's name. Explorers find it on **This Sabbath**, under **Evangelistic meetings**, with no signal too once they have opened it.

![This Sabbath on an Explorer's phone with the first night of a series: its name, where, 5:30 to 9:00 PM, the topic, and each part of the night with every column.](screenshots/walkthrough/30-this-sabbath-meeting.png)

**Kept on the device first, and with your account**, exactly as the Sabbath program is: it works with no signal, and in a church's own app with the account copy it is on every device its maker signs in on. Up to 60 series on a device, 31 nights in a series, 20 blocks in a night, six columns and sixty lines in a list. Guides and leaders can also plan on **This Sabbath**, which opens with no signal.

#### Folders, calendars and every device

Asked for on 2 October 2026.

**Folders.** Every Sabbath program and every series has a **Folder** box. Type a name ("Quarter 4", "Youth Week") or pick one already used, and the list groups by folder, each one folding open and shut with how many it holds. Anything in no folder is listed first. A folder needs no making and no deleting: it is there while something is in it. A device keeps up to 120 programs and 60 series.

**On your calendar.** **Add to calendar** downloads a calendar file (`.ics`, the standard every calendar takes). For a series it holds every night, or the one night chosen under **What**; for a Sabbath program, each part of the day that has a start time. An iPhone or a Mac adds them with one tap, Outlook opens the file, most Android calendars open it from the download, and Google Calendar imports it on a computer (**Settings**, **Import**). A night with no end time is given three hours; a part of the Sabbath runs to the end of its minutes, or to the next part, or an hour. Times carry no time zone, so 5:30 PM is 5:30 PM on the phone in the hall. **Google Calendar**, shown when one night is chosen, opens Google Calendar with that night filled in, ready to save.

![Taking a series away: the Word file, the picture, text, and Add to calendar and Google Calendar, with what each does.](screenshots/walkthrough/33-meeting-calendar.png)

What the calendar is not: something that updates itself. Change a night, and download the file again. Each event keeps the same identity inside the file, which the standard says a calendar should use to replace the night it already has rather than add a second; that has been checked in the file, not yet on every calendar. What goes in is **what is shared**, never a **Team only** block or a platform note, because a calendar can itself be shared.

**On every device you sign in on.** The device still comes first: a program or a series is saved where it is typed, and works with no signal. In a church's own app whose database has had migration `20261002150000`, the account keeps a copy too. Under **Saved**, the screen says which:

| It says | It means |
| --- | --- |
| Saved on this device and with your account, so it is on your other devices too. | Sent. Open the Office on the laptop and it is there, and a change on one device reaches another that is open within moments. |
| Saved on this device. It reaches your other devices when there is a signal. | No signal, or the account could not be reached. It goes up when the signal comes back, by itself. |
| (only "Saved", or "Kept on this device") | The sample church, or a database without the account copy yet. The device is all there is, as before. |

If the same program is changed on two devices, **the newer change wins**, item by item: the phone's edit to one program and the laptop's to another both survive. A program deleted on one device stays deleted on the others, even one that was offline at the time. **The account's copy is its owner's alone.** Not a Director, not any other church leader: nobody else's sign-in reads it, by the database's own rule. A program reaches other people the way it always did, as a post somebody chose to make.

#### Asking to walk with somebody

A Guide can see the Explorers nobody is walking with yet, and press **I have room** with an optional note. It goes to the Directors.

**It puts your name forward; it does not make the pairing.** A Director still creates it on the Pairings screen, where the limit of five is checked. A button that quietly created a relationship from a list of requests is how somebody ends up with six people.

**The Explorer is never told they were asked for.** Being wanted and not chosen is not something anybody should have to read about themselves.

> **NOTE** · This widens what a Guide can see, on purpose
>
> A Guide can normally read exactly two accounts: their own and the Explorer they walk with. You cannot ask to walk with somebody you cannot name, so a Guide now sees the **name** of any Explorer in their church who is waiting. Nothing else comes with it: no birthday, no contact details, no stage, no messages, no prayer requests, no notes.

#### The Guides' room

A place for Guides and their Directors to talk to each other. Explorers cannot see it. Every conversation in the rest of the app is one Guide with one Explorer, which is right for that relationship and leaves a Guide with a hard week entirely alone.

> **CAUTION** · A room, not private messages
>
> Everybody in the room reads everything in it, and that is what makes it safe to have rather than a limitation. Guide-to-Guide direct messages would be a second private channel with no oversight, in an app whose whole design is that private conversation happens in one place and can be reported. Anyone can delete their own message; Directors can delete any.

### Admin Reports

**Reports have a room of their own: Admin Reports.** It is in every leader's Menu, and in **Settings, Admin Reports** for everybody. Until 27 October 2026 it was an online court room; that is gone, and it is now the list of reports and one conversation about each.

**The list** groups what is yours to see: **About you** (a conversation a Director has asked you into), **Waiting for a Director**, **You are helping with these**, **Reports you raised**, and **Everything else**. Each card says what the report is about, who raised it, when, and whether it is waiting, with a Director, or closed.

**Picking one up.** A Director presses **Pick this up**. The person who raised it is told, and the conversation opens. One Director speaks for the church at a time; **Hand it back** lets somebody else pick it up. Nobody can pick up a report about themselves, and a report about a Director or an Executive Director is for Executive Directors only.

**The conversation.** It says at the top who is in it. The person who raised the report and the Director holding it write in it; every other leader who may handle the report can read it, so nothing is said there between two people only. Nothing written can be changed or taken back.

**Bringing in the person it is about.** Once the Director holding it has read the report, they can press **Bring them into the conversation**. The app says first what that does: the person will read the report and everything already said, and can answer; the person who raised it is told. It cannot be undone. Wait, or do not do it, when somebody may be unsafe. They never see evidence attached to the report. A report made before 27 October 2026 cannot be opened to the person it is about at all: it was made under the promise that they would never be told.

> **IMPORTANT** · What the person reporting is told
>
> The report form says, before anything is sent: the person is not told when it is sent; a Director reads it first and may then bring them into the conversation, and you will be told if so; they never see the pictures or files you add.

**When something has to stop**, **Suspend or remove** is in the Admin room under **Safeguarding**, below the reports. Suspend switches an account off at once and can be lifted; remove is permanent and asks twice.

**Nothing in a report is lost when an account goes.** If somebody's account is deleted, the reports they were part of stay, with the conversation and the evidence, and their name shown as *(account deleted)*.

The full rules, in plain words, are in *Reports and the record*.

On a Guide's **Care** tab for one Explorer, prayer requests are always shown, even when there are none. The card used to disappear when empty, so the tab held only private notes and read as though a Guide could not see prayer requests at all.

### Safeguarding

Anybody can report a conversation. When they do:

- The church's Directors are notified at once, except the person the report is about. A report about a Director goes to senior leadership instead.
- A Director can read the conversation in place, with what came before and after, rather than as a single quoted line.
- **The person reported is never told.** No message, no notification, nothing they could notice.
- The reporter's name is visible to Directors, because a Director cannot support them or tell a genuine concern from a grudge without it.
- Reports are never deleted, whatever is decided, and they stay when an account is deleted.

**A post on a guild board is reported the same way** and arrives in the same queue, marked *Guild Room post*, with the post quoted underneath. The Director can close the report as usual and can also **delete the post**. Only leadership of that church can take a post down, and the removal is recorded in the security audit.

The quoted text is a copy taken when the report was made, so it is still there after the post is gone, including when the author deleted it themselves.

### The security audit

**Admin → Security** is a plain list of things that happened to accounts: a name changed, a detail changed, a safeguarding report raised, somebody suspended, restored, removed, approved or disapproved, and a guild post taken down. Each line says who it was about, what happened, when, and how serious it is.

**It carries no conversation and no file.** Nothing anybody wrote to anybody else appears here, and the screen says so. It is a record of *administration*, not of speech.

Who sees whom follows rank, and only in one direction:

| You are | You see activity about |
| --- | --- |
| A Director | Guides and Explorers in your church |
| Senior leadership | The same, plus Directors |

A Director is not shown which *leader* acted on something, and those lines read *Church leadership*, because a Director reading a log of another Director's decisions is oversight pointing the wrong way. Senior leadership sees the names.

It lives inside Admin rather than as a room of its own, because it is a leadership tool and a door in the room list that only two roles can open is a door most of the church is invited to rattle.

### Reading the numbers

The Church screen opens with four headline figures: Explorers, Guides, Graduated, and how many are waiting for a Guide. Under them sit two charts, each answering one question a Director actually asks.

**Who is using it.** One panel for Guides and one for Explorers, each showing everybody on the roll for today, this week and this month. The blue part of the bar is the people Beacon recorded doing something; the brown part is the rest.

> **CAUTION** · What "active" does and does not mean
>
> **It is not a count of visits.** Beacon does not record when somebody opens the app, so a number claiming to be visits would be invented. Active means the app recorded them doing something: sending a message, a step on a journey, arranging a meeting, or writing a post or a study.
>
> An Explorer who met their Guide for coffee and wrote nothing down is in the brown part. That is not a failure and it should not be treated as one. What is worth acting on is a whole month of brown for one person, and *Waiting for a Guide* above zero.
>
> Today will almost always look low, and that is the day, not the church. Read the week and the month.

**Who is arriving.** One small chart for each role. Choose the period from Daily, Weekly, Monthly, Quarterly or Yearly. All four share one scale, so a tall bar means the same number of people wherever it appears.

Somebody counts as arriving on the day they finished signing up, not the day their invitation was sent. An invitation that sat unopened for three weeks would otherwise land on the wrong week.

Underneath, in the same period, is what the church decided about people: how many were let in, turned down, suspended, had a suspension lifted, and removed.

> **NOTE** · Removed and deleted are one number
>
> In Hope Beacon, removing somebody from the church deletes their account. There is no separate state where a person has been put out but still has a login. The record of the removal survives them, which is the point of keeping it.

> **NOTE** · Average and middle period
>
> Both are shown because they disagree in the case that matters. One busy week after a quiet month pulls the average up; the middle week is closer to an ordinary one.

**Five ways to take the numbers with you**, and each says what it is for.

| Format | Use it when | Opens in |
| --- | --- | --- |
| **Sheets** | You want to work on the numbers yourself. Keeps both tables and their headings. | Excel, Google Sheets, Numbers |
| **Document** | You are sending it to somebody who will edit it. | Word, Google Docs |
| **PDF file** | You are sending it to somebody who should not edit it. Downloads straight away. | Anything |
| **Print** | You are handing round paper at a meeting. The dialog can also save a PDF, and lets you pick the paper. | Printer, or save as PDF |
| **CSV** | You are feeding it into another program. | Anything at all |

**Every file carries the same explanations**, not just the figures: what "active" means and does not mean, that "nothing recorded" is not the same as idle, and that removed and deleted are one number. A spreadsheet with a column headed *Active* and no definition beside it is how somebody decides that eleven of nineteen Guides are not working.

Every file also carries your church's name and the date it was made, and nobody's name is in any of them.

Every one of these numbers is a count. No name, no message and no prayer appears on this screen or in the file, and the part that counts messages runs inside the database and hands back only a total, so a Director reading "eleven Guides were active" is not reading anybody's conversation.

> **NOTE** · An Explorer does not see the church counted
>
> *Your church at a glance* — Guides, Explorers, waiting for approval, graduated, where people are on the journey — is on the Church screen for Guides and leadership, and not for Explorers. It names nobody and shows no conversation, which is why it was on everyone's screen at first. Safe is not the same as theirs: it is the church looking at itself, and an Explorer opening their church screen was shown a tally of how many people like them there are and how many had "graduated". Community Blogs and the church's notices are what that screen is for.

### The board report

Admin has a panel with the four numbers to read out at a board meeting, and a Print button. It names nobody. If a board member wants to know how one particular person is doing, the answer is to ask the Guide walking with them. The app will not show it.

## 5. Getting it onto a phone

Hope Beacon installs from the browser. There is no app store, no download, and no review process. Once installed it has its own icon, opens without an address bar, and keeps working when the signal does not.

> **IMPORTANT** · iPhone and iPad: only Safari can install
>
> Apple permits only Safari to add an app to the Home Screen. Chrome, Firefox, Edge and Opera on an iPhone cannot do it, and no amount of work on our side can change that. Neither can the browser inside Messenger, Facebook or Instagram.
>
> What we can do is make leaving take one tap instead of three steps, and that is what the app now does.

### If you are not in Safari: one tap

Open the app in Chrome, Firefox, Edge, or from a link inside Messenger or Facebook, and it says which browser you are in and offers a single button: **Open this page in Safari**. Tapping it reopens the page you are on, in Safari, with nothing retyped. From there, Share and Add to Home Screen work normally.

This matters most for somebody holding an invitation. The old advice was to switch to Safari, and people did that by opening Safari and typing the address, which loses the invitation link they were on. That is the version of the bug reported as (a bug report). The button carries the exact page across.

> **CAUTION** · Honest about the limits of this
>
> The handoff uses a URL scheme Apple has never documented. Most browsers and most in-app browsers honour it. Some refuse, and when they do, *nothing happens and nothing says why*.
>
> So the written steps stay on the screen underneath the button, always, and there is a Copy link button for the person whose browser refuses both. It has been tested with simulated iPhone browsers in an automated test. It has **not** been tested on a physical iPhone.

### iPhone and iPad, by hand

1. Open the church's address **in Safari**. If you are in another browser or inside a chat app, use its **•••** menu and choose **Open in Safari**.
2. Tap **Share**, the square with an arrow coming out of it.
3. Scroll down and tap **Add to Home Screen**.
4. Tap **Add**, top right.

> **CAUTION** · If somebody installed before 26 August 2026
>
> What they have is a bookmark, not an app, and it will not convert itself. Older iPhones needed a tag the framework had stopped emitting, so Add to Home Screen produced an icon that opened Safari with the address bar showing. Nothing errored, which is why it was reported as (a bug report).
>
> The fix is deployed. Those people must **delete the old icon and add it again**.

### Every other browser

**Settings asks which browser you are in and gives that browser's steps.** It guesses from the browser itself and opens on the right one, and the whole list is one tap away if the guess is wrong.

![Settings, General. Installing is the first card, and Show me how gives the steps for the browser you are in.](screenshots/walkthrough/13-settings.png)

| Browser | Where | What to press |
| --- | --- | --- |
| **Chrome** | Android, Windows, Mac, Linux, Chromebook | Phone: **⋮** then **Add to Home screen**. Computer: the install icon at the right-hand end of the address bar. |
| **Microsoft Edge** | Android, Windows, Mac | Phone: **•••** at the bottom, then **Add to phone**. Computer: the install icon, or **•••** then **Apps** then **Install this site as an app**. |
| **Samsung Internet** | Samsung phones and tablets | **☰** at the bottom right, then **Add page to**, then **Home screen**. |
| **Opera** | Android, Windows, Mac | Phone: the menu, then **Add to**, then **Home screen**. Computer: the install icon in the address bar. |
| **Brave** | Android, Windows, Mac | Phone: **⋮** then **Add to Home screen**. Computer: the install icon, or **☰** then **Install Hope Beacon**. |
| **Vivaldi** | Android, Windows, Mac, Linux | The menu, then **Add to Home screen**. Computer: the install icon. |
| **Firefox** | Android only | **⋮** then **Add to Home screen**. |
| **Hola, and any other Chromium browser** | Android, Windows, Mac | Open the menu and look for **Install**, **Install app** or **Add to Home screen**. |
| **Safari** | iPhone, iPad | **Share**, then **Add to Home Screen**. The only one that works on Apple. |
| **Safari** | Mac | **File**, then **Add to Dock**. |

> **NOTE** · Why the list ends with a catch-all rather than every name
>
> Hola, Kiwi, Yandex, UC, DuckDuckGo and the rest are all built on the same engine as Chrome, so they install the same way and only the wording moves. Naming every browser that exists is a list that is wrong the week after it is written; **Install** or **Add to Home screen** is what to look for in any of them.
>
> Two things decided that the browser is *offered as a choice* rather than detected. **Brave does not put its own name in the identifier a browser sends**, so it cannot be recognised that way at all. And searching that identifier for "Hola" matches `Le Hola`, which is a **phone model**, not a browser: a member on that handset would have been told they were using something they have never installed. Both are checked by a test.

> **GOOD TO KNOW** · Firefox on a computer cannot install web apps
>
> Not a setting, and nothing to turn on. Use Chrome, Edge or Safari on a computer. Firefox on a phone is fine and is in the table above. The app says this plainly rather than offering steps that cannot work.

> **GOOD TO KNOW** · On a computer, the invitation to install stays out of the way
>
> In Safari on a Mac, and in Chrome when it offers to install, a card in the bottom-right corner invites you to add the app. It sits above the **Talk** button, and it is not there at all while a conversation, the bell's list or any other panel you opened is showing, so it can never cover **Send**, **Report** or your notifications. Until 4 October 2026 it sat on top of Talk, and on a Mac the conversations could not be opened until the card was closed. Close it with its **×**, or **I already have Beacon installed**.

### With no signal

**Every screen opens with no signal**, once the app has been opened with one. Beacon is a web application, not an offline-first one: the church's records live in its database, and sending anything needs a signal. What the phone keeps is every screen and every tool: the Music room and its five folders, This Sabbath, the Office, the study room, the drawing board and the PDF reader in Pieces, and a Guide's Explorers' own pages. Signed in, each screen shows what it showed the last time it was opened with a signal, and the top of the screen says **Offline**. Sending a message, posting or answering needs a signal; the app says *That could not reach the church* when it could not.

**Settings, General says whether it is all there.** *Every screen and tool is on this device, ready for no signal*, or *Getting ready for no signal: 120 of 204 files kept*, which finishes on its own while there is a signal. The first time it is about 5 MB, fetched in the background; after an update, only the files that changed. With Data Saver on, the three biggest tools (the study room's editor, the drawing board and the PDF reader) are kept the first time they are opened instead.

> **GOOD TO KNOW** · What is kept for a signed-in person, and when it goes
>
> Only what that person's own screens read from the church's database, kept in the browser for their account alone, and never shown to another account on the same device. It is deleted when they sign out, and when somebody else signs in on that device. Nothing that changes anything is ever answered from the copy: a message that could not be sent says so.

> **GOOD TO KNOW** · Left out, by name
>
> Three extras of the libraries the app uses are not kept, because they cost about 13 MB together and nothing in the app needs them to open: the colours for code in 300 programming languages (code is shown in one colour), drawing a diagram from text, and the drawing board's other languages (it is always in English). Each is kept the first time it is used with a signal.

Before 16 October 2026 this was not true, while this book said it was. With the server stopped, 10 of 27 screens opened and four of the Music room's five folders did not, because only the pages were kept and not the code each folder loads as it opens.

### Updates

Nobody reinstalls. When a new version ships, every open copy notices within seconds and offers to refresh. The app will not reload while a message is half written.

> **GOOD TO KNOW** · An update does not sign anybody out
>
> Signing in is stored in the browser, tied to the database project, and shipping new code does not touch it. Nor does the offline cache being rebuilt, nor the crash recovery, which clears caches only. There is a test that fails the build if that ever stops being true.
>
> **Two things do end every session, and both are in Part 7:** moving to a different database project, and changing the web address.

### Something to listen to

There is one player, in two sizes, and they are two views of the same thing rather than two players.

**The small one** sits in the right-hand column of every room. Shut, it shows what is playing and the volume. The **⋯** at its top right opens it, and it remembers which you chose on that device. Open, it has the same three tabs as the full one.

**The full one** is the first thing in the **Music** room, in its **Listen** folder, and it is the only place it appears. It moved there from My Files on 4 October 2026, with the playlists and the calming sounds (see *The Music room* below); each file in My Files keeps its own Play button for a quick listen. Before that it had also sat on My Journey and on a Guide's workspace, where it was the largest card on a screen meant to be about somebody's next step.

It is a real player, not a play button. Both sizes have:

- a **progress bar you can drag**, with the time so far on the left and the time remaining on the right;
- **previous** and **next** through whatever is queued;
- **back ten seconds** and **forward ten seconds**, which is what you actually want in a talk;
- **mute**, and a volume slider.

Pressing previous once restarts the track you are on, the way every player people already use behaves. Pressing it again goes back a track.

**Video plays too, with a picture.** A video's picture appears in whichever player you are looking at, and follows you: start one in the Music room, go back to your room, and it keeps playing with its picture in the rail.

Three tabs, in the order most people want them.

- **Vault** is your own music and video, saved on this device. There is a search box over it, because a vault worth having is a vault too long to scroll, and a **Save music or video** button that puts more in. Files stay on the device and are never uploaded.
- **Playlists** are your own, saved on the device and never uploaded: name one, then add whatever is playing to it. A playlist can mix ambience and your own recordings, so rainfall behind a sermon is one list.
- **Ambience** is **made on the device as it plays**. There is no file to download, it costs no data, and it works with no signal. It has no progress bar, because it has no end; the player says so rather than showing a bar that never moves. It comes in **two groups, and the split is the point**: *Calm* (rainfall, distant surf, night wind) is made to sit with while you read, and *White noise* (soft hush, plain hush) is brighter and flatter to cover the people talking around you. They used to be one list of three, and people looking for something restful kept landing on the flattest thing in it and reporting that the sound was unpleasant. Each one now says what it sounds like underneath its name, including the honest warning on the harshest.

Both sizes drive the same element, so starting a track in the Music room and walking back to your room keeps it playing.

What somebody listens to while they read is nobody else's business, which is why the vault and the playlists stay on the device rather than in the church's database.

### The Bible beside the notes

A **Bible** button on every page of the Study Room (22 December 2026; `components/study/StudyBible.tsx`, `lib/study/bible.ts`). The King James Version, in the public domain, is plain files in `public/bible/`, so no Bible website is asked for anything. It sits beside the page on a computer and over its foot on a phone; a verse is added as a quote with its place, **Related verses** lists other places that speak of the same thing, with their words (24 December 2026; `public/bible/related/`, OpenBible.info, CC BY 4.0), and **From memory** hides more of it at each step. Where the words come from, and why only this Bible: [BIBLE-TEXTS.md](BIBLE-TEXTS.md).

### A guided study, read aloud by a person

**Meet Jesus** stands first under Start studying (24 December 2026; `components/study/StudyGuided.tsx`, `lib/study/guided.ts`, `lib/study/guided-page.ts`). Seven people who met Jesus in the Gospel of John, each in five steps: **Listen**, **Look**, **Say it**, **Live it**, **Ask**. The verse being read is lit and underlined, and a tap on a verse reads from there. The passage is put away for Say it, because saying a thing from memory is what helps it stay, and one tap brings it back. The answers go on one ordinary page for each meeting, in the folder Meet Jesus, as they are written, so somebody can stop halfway. Nothing is marked, and no leader is told.

**At the end, one thing can be told to the person you walk with** (`lib/one-thing.ts`). A button puts it in their message box, with a request to be asked about it when the two meet; the question for them goes the same way. Nothing is sent until Send is pressed. With several people it asks who. The chat opens above the study, and Back returns to it (`openTalk(id, true)` in `lib/talk-open.ts`). There is no tick, count or reminder, and a copy must not add one: [ONE-THING.md](ONE-THING.md) says why.

**The voices are people.** The King James Version is read by Michael Armenta for LibriVox. The recordings are in the public domain in the United States and kept in `public/bible/aloud/` with their credits. No voice is made on the device and no words are sent away to be spoken. A reading is fetched when Play is pressed, then stays on the device. How a reading is checked: [BIBLE-TEXTS.md](BIBLE-TEXTS.md). The questions are open ones, and a church should have somebody read them, as with any lesson.

### Ten minutes at home

Worship at home with nothing to prepare (24 December 2026; `app/together`, `components/home-worship/HomeWorship.tsx`, `lib/home-worship.ts`), for every role. A card on Home and one in the Study Room open it. **Sing** has a verse of a hymn and its tune, **Read** a short King James passage that a person can read to you, **Talk** a question for everybody and one for the youngest, and **Pray** a short prayer for a home without words of its own yet. There are 28 readings, the same for every home on the same day; Friday's welcomes the Sabbath. It opens with no signal, and the screen stays lit until the end.

**It keeps nothing.** There is no tick, count, reminder or list of who opened it, on the device or for a leader, and a copy must not add one: [TEN-MINUTES-AT-HOME.md](TEN-MINUTES-AT-HOME.md) says why. A church should have its pastor or an elder read the questions and prayers first.

### Reading a book, and remembering it

Two rooms beside the pages of the Study Room (23 December 2026; the reading behind them is in [STUDY-RESEARCH.md](STUDY-RESEARCH.md)).

- **Read** (`components/study/StudyReading.tsx`) opens a PDF kept on the device, in the same reader as My Files (`components/PdfReader.tsx`). **Book** turns pages like paper, by hand, by a tap on the edge or by a button (`components/BookPages.tsx`, `lib/page-turn.ts`); a device set to less movement changes the page at once. **Words** shows one page's writing large (`components/PdfWords.tsx`). Find has the contents, bookmarks, page numbers and a word to look for (`components/PdfFind.tsx`). In the Study Room a paragraph can be answered in the person's own words, which goes on their own page of notes for that book, or made into a question for Review. The file never leaves the device; the place and the bookmarks are kept on it and go at sign-out (`lib/reading-place.ts`).
- **Review** (`components/study/StudyReview.tsx`, `lib/study/review.ts`) brings back verses and questions after 1, 3, 7, 14, 30, 60 and 120 days. The cards are part of the person's own room, so the same owner-only rules cover them. There are no scores, no streaks and no count for a leader to see.

### The Music room

Asked for on 4 October 2026.. **Music** is a room for every role, in the Menu and down the left on a computer, and it works the same on the live app and in the sample church because it never touches the church's database. Its six folders (Learn, with lessons, hymns and games, came on 22 December 2026; `components/music/LearnPanel.tsx`, `lib/music/practice.ts`) each open simple, with a tick box at the end, **Advanced settings** (asked for on 5 October 2026.), that opens the rest; it is off until ticked, remembered on the device, and unticking it puts the folder back as it was:

The room is a place of its own, as the Study Room is (22 December 2026; THE ROOM IS ITS OWN PLACE in `app/globals.css`): the app's bars are put away by CSS alone, **Leave** goes back, and the six parts stand across the top of a screen held upright or down the left of one held sideways. **Turn sideways** (`lib/music/sideways.ts`) turns a phone that allows it, and on a phone held sideways a small button beside Leave, a phone standing up with a turning arrow, turns it back (24 December 2026); leaving the room lets go of the lock.

- **Listen**: the full player above, its playlists, and the calming sounds. Music added here is saved with the rest of your files on the device, so My Files lists it too.
- **Tuner**: a dial with the note in the middle and one round microphone button. Sing or play a held note and it names the note (A, C♯) and its octave; a marker on the dial leans left when you are flat and right when you are sharp, and the dial says **✓ In tune** or how far off (**♭ 12**). The in-tune zone (within 5 cents) is a green band with a bold centre line, drawn in colours that follow the look, light or dark. It reads every frame, moves to a new note within about a tenth of a second, keeps the reading steady on a singer's vibrato, and holds the last note for a moment when the singing stops (`lib/music/pitch-tracker.ts`). **Guitar**, **Ukulele**, **Bass** and **Violin** tune strings (`lib/music/strings.ts`): the nearest string is found, or the one tapped is waited for however slack it is; within 3 cents for 0.7 seconds ticks it. The stripes under the dial crawl at three pixels a second for each cent and stand still in tune. **Starting note** plays a note for two seconds, like a pitch pipe. **Concert pitch** is one line until tapped; opened, it moves A from 440 Hz (anything from 400 to 480), the common pitches one tap away (415 Baroque, 432, 440 Standard, 442 Orchestra), every change played and said in a line ("2 Hz above the standard 440: every note sounds about 8 cents higher"), and **Listen for the A** takes the A of the organ or piano in the room and offers it, never set without asking. The phone remembers the choice, and the dial shows it when it is not 440. **Advanced** opens **Sing the note**: a piano keyboard; tap a key, sing it and hold it, and after about two-thirds of a second it says **Perfect** (within 10 cents, with a burst of notes that stands still under Reduce Motion), **Close** (within 25, and which way to go) or **Try again** (and what was sung, such as *You sang C4 ↑*); sing again after a breath and it grades again.On every device: a phone has one column and one octave; a tablet or a computer puts the dial beside its settings or beside Sing the note, with two octaves and the grade beside the ring; on a computer a note is typed (**A S D F G H J K** are C to C, **W E T Y U** the black keys, **Z** and **X** the octave, the letters shown on the keys), and **Play**'s keyboard plays the same way. On a computer the Music room keeps the whole width of the window, the desk waiting in its drawer (the tab on the right edge) until the window is 1680 pixels wide, so on a 1300 x 615 laptop window the dial, both octaves and the grade are on the first screen. The tuner's ear was measured against real singing marked by people (vocadito) and every note five voice parts sing, and four faults were fixed; `docs/MUSIC-RESEARCH.md` has the numbers. **More tools** holds **Your voice**, the last ten seconds of the voice drawn across one octave of named rows that follows it, each note its own line; a **drone** held for as long as wanted at the concert pitch, in a soft voice, organ or flute; and the notes as a B♭, E♭ or F instrument reads them (a concert A reads B on a B♭ clarinet).
- **Conductor**: a metronome from 30 to 240 beats a minute, with its Italian name (Largo, Andante, Allegro), and a drawing of the conductor's hand for 2/4, 3/4, 4/4 and 6/8 that falls into each beat, springs out of it and curves to the next (**Straight** draws straight lines instead). **Tap the beat** sets the tempo from your own taps. Untick **Sound the clicks** to follow the hand in silence. The screen stays on while it runs. **Advanced** adds quieter clicks between the beats (2, 3 or 4 to a beat), each beat loud, normal or silent (a silent beat still moves the hand), **Count in, then silent** (one bar of clicks, then the hand alone), a **speed trainer** that adds a few beats a minute every so many bars up to a tempo you choose and never past it, and **saved tempos** by name.
- **Pieces**: **Scan a page** turns a photo of printed music into a clean page: straightened, cropped to the paper, black on white, even with a shadow across it, and **Read its notes and play** plays it (23 December 2026; `lib/music/page-read.ts`, on the phone and in a thread of its own; `docs/MUSIC-RESEARCH.md` says how well). **Try these** is a shelf of six pieces (`lib/music/shelf.ts`, credits in `public/music/CREDITS.txt`). **Open a score or PDF** reads MusicXML (.musicxml, .xml, or compressed .mxl), or a PDF that a notation program exported (6 October 2026: one with a SMuFL music font, read note by note on the phone by `lib/music/pdf-score.ts` from what pdf.js finds in it; 99.78% of notes exactly right on 80 chorales it had never seen; a scanned PDF, or one whose symbols it does not know, is read as pictures), and plays every part, with **Your part** louder, any part silent, any tempo, from any beat you tap. Both are kept on the phone; a PDF is kept as itself and read again each time, and says under its title that it was read from the print. **Advanced**, on a score: transpose up or down a semitone at a time (an octave each way), loop a passage between two beats, **I sing my part** (your part silent and drawn faintly), and the sound. A line above the strip says what it will play. **About this piece** (6 October 2026) explains every score from its own markings (`lib/music/explain.ts`): a sentence or two on its character (pace from the tempo, bright or reflective from a major or minor key, the shape of its loud and soft, where it slows), its tempo, time, key and length, each marking bar by bar, each part's range and widest leap (flagged to practise at a sixth or more, or a tritone), and the words joined back into words. When the file names no mode, the key is told from where the lowest part ends. **Conduct this piece** opens the Conductor set to the score's time and tempo.
- **Play**: a piano keyboard of one octave at the concert pitch, held keys sounding for as long as they are held, **Lower** and **Higher** an octave at a time. **Advanced** adds the sound, the six chords of a key (I, ii, iii, IV, V, vi) a tap each, and a **beat maker**: bass drum, snare and hi-hat in sixteen steps, four ready-made beats and an empty grid, a tempo that changes while it plays, and beats saved by name on the device. Leaving Play or locking the phone closes its audio.

![The Tuner on a phone: the dial, a C4 sung and in tune, and the round button, green while it listens.](screenshots/walkthrough/47-tuner.png)

![The Tuner's Concert pitch, opened: one tap for each common A, a line saying what it does, Hear A, and Listen for the A.](screenshots/walkthrough/42-tuner-pitch.png)

![Sing the note on a phone, in the Tuner's Advanced settings: a keyboard, waiting for a key to be tapped.](screenshots/walkthrough/44-sing-the-note.png)

![Sing the note after C4 was tapped and sung: Perfect, with a burst of notes.](screenshots/walkthrough/45-perfect-pitch.png)

![Sing the note on a wide computer screen: beside the dial, two octaves with a letter on each key, A typed for C4, and Perfect.](screenshots/walkthrough/48-sing-the-note-computer.png)

![Your voice on a phone: one octave of named rows that follows the voice, C4 lit as the note being sung, and C4, E4, G4 and D4 each drawn as a line of its own.](screenshots/walkthrough/46-your-voice.png)

![Pieces with the test hymn's PDF opened on a phone: the note under the title says it was read from the printed notes, and About this piece explains the score from its own markings.](screenshots/walkthrough/41-music-pdf.png)

> **GOOD TO KNOW** · The microphone, and what is kept
>
> The tuner asks for the microphone only when its round microphone button (or a key in Sing the note) is tapped. It measures the sound on the phone and throws it away: nothing is recorded, kept or sent. It lets go of the microphone when the button is tapped again, on leaving the Tuner, and when the phone locks or another app comes to the front, which turns the phone's recording light off. A scanned page is kept as the clean page only, never the photo, so nothing the camera wrote into the photo (such as where it was taken) is kept.

> **GOOD TO KNOW** · What is not there yet
>
> Handwritten music is not read. A scanned page is read less surely than a PDF made by a notation program, most of all a worn photocopy, so the app says to check it against the page. `docs/MUSIC-RESEARCH.md` has the measurements and what still goes wrong.

### How you get around: Menu, People, My Files

On a phone and an iPad, a bar along the bottom of the screen has three words on it, and it **is** the navigation. On a computer the same rooms are listed down the left side instead, and a light bar runs across the top (see *The look* below). So does a large iPad turned sideways, which is as wide as a laptop, so it keeps the sidebar. The bar's three words:

- **Menu** lists every room you have, written out: Home (with its **Blog** and **Announcements** folders), your own screen, **This Sabbath**, the **Study Room**, **Music**, My Files; the **Office** for Guides and leadership; and **Admin Reports** for leadership. Your profile is at the top; Settings is under **You**; the way out (Sign out) is at the bottom. **Signing out ends that sign-in for good**, not only on the screen in front of you: the app tells the sign-in server too, for this device only, so your other devices stay signed in. If the phone is offline it still signs out, and the server's copy runs out on its own. The sample church also has **Mail** under You, a pretend inbox; a church's own app does not.
- **People** opens your own people: a Guide's Explorers, an Explorer's Guide, a Director's Admin.
- **My Files** opens your own files.

On a phone or a pad (6 October 2026), My Files opens with a short title rather than a banner, one row of filter chips with a count on each, and cards held to three lines. **On this device** puts **Upload files** and **Add a link** at the top, the link form opening only when asked for, and deleting a file kept only on the device takes a second tap. On a computer it is the page it was.

![My Files on a phone, On this device: Upload files and Add a link at the top at one width, then the device's own files, then the note that music has its own room.](screenshots/walkthrough/43-my-files-device.png)

**15 November 2026.** With nothing kept on the device, My Files opens on **On this device** with Upload and the link form showing, scrolled into view; files (many at once) or a link can be dropped onto the card. A **PDF** or an **EPUB** has **Read**: a full-screen reader with **Book** (one page, or two side by side from 900px wide, the cover alone, turned by button, key, swipe or a tap at the edge) and **Scroll**. An EPUB adds Contents, text size, Paper/Sepia/Night, and the place remembered per book on the device. The EPUB is treated as untrusted code: its chapters are rebuilt from an allowlist, carry their own policy and sit in a sandboxed frame with no scripts (docs/SECURITY-LAYERS.md).

![The Menu, for a Guide in the sample church. Every room is written out, with the bar along the bottom that a phone and an iPad use.](screenshots/walkthrough/19-menu.png)

Six of those rooms have **subrooms** inside them, offered as **one drop-down** at the top when you open one. Closed, it names the subroom you are in, says how many there are (*2 of 4*), and shows a count when something is waiting in another one; tap it and every subroom is listed. It is a drop-down on every screen size, because people did not know to swipe the row it replaced. The sections of one person's page (Appointments, Journey, Care and the rest) open the same way. See *Rooms and subrooms* in Part 4.

> **IMPORTANT** · There is no left column any more
>
> Until 30 September 2026 a laptop had a column of rooms down the left side, and a phone had a row of small icons under the header instead. Two lists of the same rooms drifted apart: Office, Publish and Cases were added to the column and never to the row, so for several weeks they could not be reached on a phone. Now there is one list, and the Menu draws it at every size. There is a check that fails the build if the Menu stops drawing it.
>
> The sidebar on a computer (3 October 2026) brings a column back, from that same one list: a room added for the Menu appears in the sidebar without anybody remembering to add it.
>
> **The conversation is a bubble**, the round **Talk** button in the corner of every screen, with a number on it when somebody has written. On a phone or an iPad it opens to the whole screen; on a computer it opens beside the page. **Report** is at the top of it.
>
> **Your desk** (the study timer, your note, the pocket, the player) sits beside the page on a wide screen. On a phone or an iPad it is a drawer: tap the small cabinet with **‹‹‹** on the right edge, or swipe in from that edge, and it slides in; tap **›››** to put it away. Its colour squares change the colours of the whole app, in every look: see *Your desk's colours* below.

**Tutorial, What's new and Feedback are cards inside Settings**, not rows in the Menu. On a live church that was half true for a while: only the tutorial made the move, so What's new and Feedback existed in the sample-data build and nowhere else. Both are now on a **Help and feedback** card in Settings, on both. They were rows for a while, put there because each had been reported as missing when it was only reachable by scrolling Settings. That fixed the wrong half: it made the column six entries long for three things somebody uses about once a month, and the column is what people look at all day. The unread mark for a new release sits on Settings itself, so it is still visible from every screen.

### On the desk

**The calendar is the first thing in the side panel, for everybody**, beside the page on a computer and one tap away on a phone or a tablet. It draws the month with a mark on every day that has an appointment, then the next three, or the ones on a day that is pressed: when, with whom, where, **Join** or the map, and whether it still waits for an answer. **Plan a time together** opens the place an appointment is made. **Save them somewhere else too** holds the choice of other calendars, and **Save all** puts every agreed one in a single file. Searching the app for "calendar" opens it. It shows only the person's own appointments, by the same database rules as the Appointments card, and never asks for the notes. It goes back three months.

Under it, Guides and church leaders have a panel of what is **waiting for you**. Waiting for you is everything somebody is waiting on you for: unread notifications, prayer requests, people awaiting approval, Explorers with no Guide, open safeguarding reports, and Guides asking to be paired with somebody.

**Every line goes to the exact card, not the top of a page.** *Prayer requests waiting* opens the prayer card itself; *Waiting to be approved* opens Admin already on Approvals rather than on whichever tab you last used; *Guides asking to walk with somebody* opens the Office at that card. The card is marked briefly when you arrive, so you can see which one answered the press. *Unread notifications* is the one exception and it is not a link: the bell is in the header of every screen, so pressing that line opens the bell where you already are.

Lines disappear when the work is done, so an empty panel means an empty desk.

![The side panel on a phone slides in from the right edge: the calendar first, with what is coming up under it.](screenshots/walkthrough/21-desk-drawer.png)

> **NOTE** · This is what "it doesn't go to the feature" was
>
> The lines were links, but they pointed at pages. Arriving at the top of a long screen and having to find the thing you just pressed is the same as not being sent — and pressing an `/admin` line while already on Admin did nothing at all, because the address changed and the screen did not. The desk rail is drawn on the page it links to, so that was the usual case rather than an unlucky one.

**Explorers get the study timer here instead.** An Explorer has no queue of work, and giving them a "waiting for you" panel would invent one.

> **NOTE** · This panel used to be empty always
>
> It was passed a hard-coded empty list, so every signed-in person was told "Nothing waiting. A good place to be." whatever was actually waiting. It looked like a considered empty state and had never been connected to anything.

### Pop-ups on a phone held upright

Every panel that opens over the page (the bell, the account menu, the player's menu, the share sheet, the install card) is measured against the screen the phone actually has, and is pinned inside it.

Three things were wrong, and all three showed up only in portrait:

- **A panel was measured against the wrong screen.** The unit used for "most of the height" is the page's idea of the viewport, which on a phone is the height with the address bar hidden. Held upright, a panel asking for 90% of that was taller than the screen and its bottom was unreachable.
- **A panel anchored to a button near the right edge ran off the side**, because it was positioned from that button rather than clamped to the screen. In landscape there was room and nobody saw it.
- **Anything pinned to the bottom sat under the home indicator** on a modern iPhone, which reserves about 34 points that a fixed offset knows nothing about.

They are all one component now, so a new panel gets the behaviour instead of somebody having to remember it.

### Waiting

**Opening the app shows one screen while it signs you in**: the app's own mark with a halo breathing behind it, the name, and a bar that travels without pretending to know how far along it is.

There were three waiting states and the app showed the plainest of them. The designed one existed and nothing ever drew it; what people saw was a second, flatter screen written inside the live shell, with a lighthouse drawn by hand rather than the app's actual logo. So somebody saw one mark while waiting and a different one for the rest of the session. The church app this grew out of had already found that and fixed it, and this is the same fix.

Anywhere the app is fetching something smaller, it shows the same mark turning with a word for what it is waiting on, rather than the word "Loading" on its own or nothing at all. A screen that is still fetching and a screen that has finished and found nothing used to look identical, so people pressed the button again.

A device set to reduce motion gets the same message without the spin.

### Movement

**Things move a little, quickly, and never for their own sake.** A panel unfolds from the button that opened it and folds back into it; a new subroom fades in where the old one was; a conversation slides in. Every movement in the app uses one of three lengths, 160, 220 and 280 thousandths of a second, so nothing drifts.

**Reduce motion turns all of it off.** Phones have that setting for people whom movement on a screen makes dizzy or sick, and the app honours it everywhere: nothing slides, fades or bobs, and panels simply appear. A check fails the build if any animation in the app cannot be stilled.

### The look: Classic

**The app's look has a name: Classic.** Settings → General → **Look** shows it, chosen. Asked for on 3 October 2026.

Classic is the app exactly as it is: choosing it changes nothing, and it has no styles of its own to drift. Other looks appear beside Classic as further choices, kept on the device like the text size, and Classic stays as it is. Since 4 October 2026 there are three of their own, *Beacon, Study and Focus*, and a family of five, *Frutiger Aero*, both below. A new look is added by the rule in `AGENTS.md` (section 2) and `lib/ui-themes.ts`: its styles live in a file of their own and reach only the people who chose it. Two checks hold it: one fails the build if Classic gains a style or a look's styles reach beyond that look, and a browser walk measures Classic's colours, type and shapes against the day it was named.

New features still arrive in Classic, drawn the way it already draws things. What does not change, unless the maintainers decide it should, is how Classic looks.

**On a computer, Classic is the desktop design.** On a computer (1280 pixels wide and up) every room is down the left side, the same rooms the Menu lists, with the one you are in lit, and the bar along the bottom is put away; the page starts after the sidebar. On a phone or a tablet the bar along the bottom is the navigation, as before; a large iPad turned sideways (1280 pixels and wider) has the sidebar.

**A computer's top bar, not a phone's.** On a computer the navy band across the top, with its Back arrow and a second logo beside the sidebar's, is a light bar across the page instead: the logo is in the sidebar, a computer has its own Back, and the bell, your name and Sign out sit at the right edge. The bar and the sidebar's logo row end on one line. On a phone or a tablet the header is the navy band, as before. A new look recolours the bar through its `--top-bar-*` variables (`app/desktop-layout.css`).

**The desk stays below the header, in every look.** On a computer the desk on the right sticks beside the page as you scroll, and it used to stick a fixed 76 pixels from the top, which is less than the header is tall on the live side (and less than the header plus the sample church's purple strip). So its first card slid underneath as the page scrolled. Both halves now measure their header, and the desk sticks just below whatever height that is. In Classic this changes where the desk stops, not how anything looks.

**The first frame is already in your look.** The server cannot see which look a device chose, so pages used to arrive as Classic and switch a moment later. A small script at the top of every page now puts the stored look on the page before anything is drawn. When the switch was measured it fell on a blank page and nobody saw it; it matters for a look that colours the whole page, such as a dark one.

### Beacon, Study and Focus

![Settings → General → Look on a phone: Classic, Beacon, Study and Focus, with Focus chosen.](screenshots/walkthrough/36-looks.png)

**Three more looks sit beside Classic** in Settings → General → **Look**:

- **Beacon**: bright sky, blue accents, and room cards that are easy to find.
- **Study**: warm paper and brown accents, calm for reading.
- **Focus**: a night sky with dark surfaces and pale blue accents.

Each one has the same rooms, the same people and the same rules as Classic; only how the screens look changes. The choice belongs to the device, like the text size: it is not part of anybody's account, and a church cannot set it for its members. Choose Classic to go back. The looks were drawn by Codex, alongside the rest of the work; the files are listed in `docs/FRESH-LOOKS.md`.

### Frutiger Aero: five looks in one drop-down

![Settings → General → Look on a phone: the Frutiger Aero row opened, each look with its picture and description, Frutiger Eco chosen.](screenshots/walkthrough/39-frutiger-aero.png)

**Below the four looks is one more row, Frutiger Aero, that opens to show five.** Asked for on 4 October 2026.. Each look in it has its own picture, drawn for the app, and a line saying what it is like:

- **Frutiger Eco**: sky, water and leaves; clean and fresh.
- **Dark Aero**: deep blue glass and glowing light, for long, focused sessions.
- **Technozen**: calm and minimal, soft sage, very little shine.
- **DORFic**: playful and futuristic, the glossiest of the five, early-2000s blue.
- **Four Colors**: clean and colourful; each room on the Menu gets a bright tile of its own, blue, green, orange or purple.

All five are glass and light: cards a little see-through over soft glows, a bright edge and a sheen across their tops, and a shine on the top half of every button. It is drawn with colour alone, no blur and no photographs, so a phone does no extra work to scroll it. Choose one and the row says so ("Frutiger Eco chosen") and opens on it next time. The rooms, the people and the rules are the same as in Classic, and the desk's colour squares work in these too.

**Two things are measured for every one of them**, on top of what every look is held to: a button's words still read on the brightest part of its shine, and words on a glass card still read over every glow behind it (`tests/themes-are-readable.mjs`). `tests/e2e/frutiger-aero-looks.js` walks the row and all five looks on a phone and a computer.

### Your desk's colours, in every look

![The desk drawer on a phone, under Focus, with Warm Office chosen: the page, the cards and the drawer turn a warm dark brown.](screenshots/walkthrough/37-desk-colours.png)

**The colour squares on your desk work in every look.** Asked for on 4 October 2026.. Under Beacon, Study and Focus the look used to paint over them, so pressing one changed nothing.

- **The first square is the look's own colours**, called "Focus's own" (or Beacon's, or Study's). It is chosen until you choose another.
- **The others recolour the look**: the page, the cards, the desk, the top bar and the buttons. Guides and leadership have the four Office colours; Explorers have the five Study colours.
- **Each look keeps its own light or dark.** In Focus, Warm Office is a warm evening brown, not cream; in Beacon, Slate is a cool light grey-blue, not dark. That is on purpose. Each look also has colours of its own (a pale red for a warning, a gold badge) chosen to be read on its own light or dark. A first version put the colours on exactly as they are, and a cream colour under Focus left that pale red at 1.5 to 1, unreadable. So every colour keeps the brightness the look gives it, and everything reads as well as it does in the look itself. Each square shows exactly what you will get.
- **Each look remembers its own choice**, on this device. Classic's choice is Classic's, as it always was.

`lib/room-theme.ts` does the work; `tests/room-colours-keep-the-look-light.mjs` checks every look against every colour, and `tests/e2e/room-colours-in-every-look.js` walks it on a computer and a phone.

**Text keeps its contrast in every look.** Measuring each look's own colours on the busiest screens on 4 October 2026 found a few places where a light box kept its white under Focus while its text turned pale: *What's new*, *Send feedback* and *Share Beacon* in Settings, the *Which Beacon is this* box, and the Pocket's remove button, all at about 1.1 to 1. They now take their colours the same way the rest of the app does, so every look recolours them, and `tests/text-and-ground-change-together.mjs` refuses a new one.

### Notifications

The bell in the header holds both the list and its switch. Alerts in the app are **on by default**.

**Pressing one opens what it is about.** A safeguarding notice opens the Safeguarding room for a Director and Admin Reports for anybody who has been called to a case; a prayer notice opens the prayer card; an approval opens Approvals. It also marks the notice read, which it always did — before tonight that was *all* it did, so the bold went away and the person was left on whatever screen they were already on with no idea where to go.

**They pop up on the device, not only in the list.** Tap **Turn on device alerts**, allow it when the browser asks, and one appears straight away so you can see it worked. After that, anything new reaches the notification tray on your phone or computer while Beacon is open in a tab or installed, and tapping it opens the app on the right screen.

At most three pop up at once. Somebody coming back to eleven unread things needs to be told, not buried, so the rest stay on the badge.

**Beacon has a sound of its own.** While Beacon is on the screen, an alert plays three quick glassy notes (D, A, then F sharp, held) made on the phone itself, and the phone's own notification is shown silently so the two never play together. **Settings → General → Notifications** has *Hear it* and a switch to turn it off. When Beacon is not on the screen, the phone plays its usual notification sound, because that one belongs to the phone: the web's notification standard has no way for any site to choose it. It is on screen only on purpose. On Android a sound a web app makes follows the media volume rather than the ringer, so a phone set to vibrate for church would still chime; the phone's own sound respects the ringer and Do Not Disturb. On an iPhone, Beacon's sound is quiet when the silent switch is on, and because an iPhone cannot show a notification silently, an iPhone keeps its own sound and Beacon adds none. `lib/alert-sound.ts` holds the sound and the rule; `tests/beacon-has-its-own-sound.mjs` checks both.

**Every alert sounds.** They all used to share one tag, and by the web's notification rules an alert that replaces one with the same tag makes no sound. So a second alert arriving while the first was still in the tray was silent. Each thing now has its own tag; each conversation has one, and a new message in it replaces the last and sounds again. A push from the server and the open app announcing the same thing still become one alert, because both work out the same tag from it.

**You are told when you arrive, not only while you are watching.** Signing in, or coming back to the app after being offline, checks what is waiting and says so. Before this, an alert only ever appeared if you happened to be looking at the app the moment it was created, so somebody who closed their laptop on Friday and opened it on Sunday was greeted by a silent screen with a number on a bell they had no reason to look at.

If several things arrived while you were away, you get one line saying how many rather than a stack of pop-ups.

> **NOTE** · What is not built
>
> A notification when Beacon is **completely closed** needs a push service and a signing key held on a server, which this church does not have set up. The app is ready for it: the service worker already handles a push and a tap. Until those keys exist, alerts arrive while Beacon is open in a tab or running as an installed app, which for a phone with the icon on the home screen is most of the time.

Device alerts are the browser's to grant: the panel offers to ask once, and if a browser has already refused it says where to change that rather than offering a button that would do nothing. Once granted, the panel says so, because the only other way to know it worked was to wait for one.

## 6. Email, end to end

Two providers, deliberately, because they fail in different ways and one must not be able to take the other down.

| What | Sent by | Why |
| --- | --- | --- |
| Invitations | **Brevo** | Three different messages, one per role, composed in the code and kept under version control. |
| Password resets | **Supabase**, over Brevo's SMTP | Only the auth system can mint a recovery link, so this one cannot move. |

### Why not Supabase for invitations too

Supabase Auth has exactly one "Invite user" template with no way to branch on a role. The moment three roles needed three different invitations, that template could no longer do the job. There is also a hard ceiling: the built-in mailer sends **two emails an hour for the whole project**, which one Director inviting three people on a Sunday afternoon would exhaust.

### Setting up Brevo

**Step 1.** **Verify your sending domain.** In Brevo, go to *Senders, Domains & Dedicated IPs* and add your domain. Brevo gives you DNS records to publish; add them at whoever sells you the domain and wait for Brevo to show the domain as authenticated.

**Step 2.** **Create an API key.** *SMTP & API* → *API keys* → *Generate a new API key*. It begins with `xkeysib-`. Copy it once; Brevo will not show it again.

**Step 3.** **Create an SMTP key** as well, on the same page. This is a different key for a different job, and the password reset needs it.

**Step 4.** **Check the IP restriction on both.** Brevo can limit a key to named IP addresses, and it is two separate switches: one for API keys, one for SMTP keys. Our server has no fixed address, so a key restricted this way is refused every time and Brevo's log shows nothing at all.

**Step 5.** **Store the API key in Supabase**, never in the website's settings. See Part 8 for exactly where.

> **CAUTION** · Two Brevo traps that cost a morning each
>
> **Not every key works with the API.** Keys created for other Brevo integrations are a different type, and the sending endpoint answers "Key not found" for them, which reads as a wrong key rather than a wrong kind. Create the key from *SMTP & API → API keys* and nowhere else.
>
> **IP restriction is on by default in some accounts.** Invitations fail silently until it is off for this key (step 4 above).

### Setting up the password reset

In Supabase: *Project Settings → Authentication → SMTP Settings*. Enable custom SMTP and enter Brevo's host, port `587`, your Brevo login and the **SMTP key** as the password. Set the sender to an address on the domain you verified. This also lifts the two-an-hour ceiling for everything Supabase sends.

### How an invitation is actually sent

Worth understanding, because almost every email failure has been a misunderstanding of this.

1. A Director presses Send. The request reaches a small server function, the only piece of the system holding the key that can bypass the security rules.
2. It refuses if the address already belongs to a member who has finished signing up.
3. It creates or refreshes the one invitation row for that address.
4. It mints a one-time link, composes the message for that role, and hands it to Brevo.
5. If Brevo will not take it, and only then, it produces a link the Director can pass on by hand, and says why the email did not go.

> **IMPORTANT** · The rule that broke every invitation for a week
>
> An account has **one slot** for an invitation link, not a collection. Minting a second link overwrites the first, and the first stops working immediately. The function used to mint a spare link after sending the real one, which quietly destroyed the link that had just gone into somebody's inbox. Every invitation arrived dead and the error message said the link had expired.
>
> Never mint a link after a send. Anything that calls the mint function must do it before the send, or only when the send has failed.

### What the invitation actually says now

The message leads with **how to install Hope Beacon**, with the steps for Safari on an iPhone or iPad and the steps for any other browser, and the **Accept your invitation** link sits at the foot of it rather than at the top.

That order is deliberate. The link is one-time: opening it, glancing at a sign-in screen on a browser they will not keep using, and closing it again is how somebody burns their invitation before they have the app. Reading how to install first, then accepting, is the path that works.

Each role is also told which room to open first, so the first screen after joining is not a guess.

### Changing the wording of an invitation

The three messages live in the repository at `supabase/functions/invite/email.ts`. Edit them there, in plain TypeScript, and redeploy the function. A test renders all three and checks the link appears twice, the church name is escaped, and no placeholder survives into the message.

Brevo templates are supported as an alternative but not recommended: they put the words a congregation reads behind a dashboard with no version control, and somebody must build three by hand before a single invitation can go out.

## 7. Moving to a new project

### A church's own copy, from GitHub

**Anybody can copy this app and run it for their own church, and the copy is the whole app.** The repository is public, and copying it ("forking") gives a church or a developer:

| What | Where it is |
| --- | --- |
| Every feature in this handbook, for every role | The code |
| The whole database: every table, every security rule, the conversation's replies, reactions and voice | `supabase/migrations/`, every file of it, which builds an empty database from nothing, in order |
| The server functions: invitations, notifications to phones, place suggestions, cleaning photos, removing the files of deleted records | `supabase/functions/` |
| A setup guide that assumes no technical knowledge | `docs/START-HERE.md` |
| Four ways to run it: on a computer with no accounts, on Vercel and Supabase, on a computer with a real database, and on other hosts, plus moving off Supabase entirely | `docs/DEPLOY-ANYWHERE.md` |
| A tutorial mode with invented people, which needs no setup and no database at all | Built into the app |
| Proof it still works: every change to the repository builds an empty database from those files and runs the checks against it | `.github/workflows/`, and `npm run verify` on any computer |
| Three research agents to review a change for security, design and licences, with any AI tool | `.claude/agents/`, explained in `docs/agents/README.md` |

**None of this church's people come with it.** Nothing about a member is in the repository, and checks fail the build if a key, a password or the live project's own address is ever added to it. A migration file is a blueprint: it tells an empty database what tables and rules to make. The copy starts empty and invites its own people.

**Updating a copy later** is `git pull` for the code and `npx supabase db push` for the database, in either order. A site that updates before its database keeps working: anything new that needs the database is simply not offered until the database has it (Part 9).

> **IMPORTANT** · The one thing the licence asks
>
> The app is free software under the MIT License. Run it, change it, rename it and keep your changes private if you like: the one condition is that the copyright notice and licence text stay with the source. The app links to its source from Settings → General and from its front page; if you run a changed copy, point both at your own repository by changing `SOURCE_URL` in `lib/brand.ts` (or remove them). The same card in Settings → General links **Code from other projects**: the licence of every open-source package inside the app, written at each build, which those packages ask for and you do not have to do anything about.

![Settings, General, on a phone: View the source code, Read the licence, and Code from other projects. Below them, which address and which build this copy of the app is.](screenshots/walkthrough/23-source-and-licences.png)

### Moving the project you already run

This is the part to read twice. Moving the app means moving three separate things, and they have different consequences for the people already using it.

| What moves | Effect on people already using it |
| --- | --- |
| **The code** (a new repository, a new deploy) | None. Nobody is signed out and nothing is reinstalled. |
| **The database** (a new Supabase project) | **Everyone is signed out, and their accounts do not come with it** unless you deliberately carry them over. |
| **The web address** (a new domain) | **Everyone is signed out, and every installed icon is stranded for good** on a copy that can never update. |

> **IMPORTANT** · The address is the one you cannot undo
>
> A browser identifies an installed app by its web address. Change it and every phone that installed the old one keeps a copy that can never receive another update, and no amount of work on our side reaches it. The only fix is to ask every person to delete the icon and add it again.
>
> So: decide the final address *before* more people install, or accept that one day you will send that message to everybody. There is no third option. If you do move, announce it before the switch, not after.

### Why a new database signs everybody out

Being signed in is one entry stored in the browser, and its name contains the database project's own identifier. A different project means a different name, so the browser looks for the old one, finds nothing, and shows the sign-in screen. The accounts themselves live inside the old project and do not travel with the code.

Two honest ways forward. Choose deliberately.

|  | A. Start clean | B. Carry the accounts over |
| --- | --- | --- |
| **What you do** | Run the migrations on the new project and invite everybody again. | Copy the database, including the authentication tables, into the new project. |
| **Passwords** | Everybody sets a new one. | Survive the move. |
| **Signed out** | Yes. | Yes, unavoidably. |
| **Risk** | Low. Nothing to go subtly wrong. | Higher. Needs direct database access and careful ordering. |
| **Right when** | A demo, a pilot, or a church small enough to re-invite in an afternoon. | A congregation with real history worth keeping. |

### The migration checklist

In this order. Each step is checkable, and a step that cannot be checked has not been done.

**Step 1.** **Create the new Supabase project.** Note its URL and its publishable (anon) key from *Project Settings → API*. The anon key is not a secret and ships to every browser by design; the service role key never leaves the server.

**Step 2.** **Run every migration, in filename order**, from `supabase/migrations/`, more than a hundred files and more with every update. They build on one another, so the order is not optional. `npx supabase db push --db-url "<the connection string>"` runs them all in order and remembers which ran (`docs/START-HERE.md`, Step 3); pasting each into the SQL editor in filename order works too.

   *Check:* the `profiles`, `pairings`, `invites` and `app_settings` tables exist, and row level security is on for all of them.

**Step 3.** **Deploy the edge functions.** `supabase/functions/invite` is required: it sends every invitation. `erase` is required before real members join: it removes the stored files of deleted records, which the privacy notice promises (`docs/GOING-LIVE.md`, step 4). `notify` (alerts on a phone when the app is closed), `photo-check` (takes a photo's location out on the server as well as in the browser) and `places` (place suggestions for a meeting in person) are optional, and each has its step in `docs/START-HERE.md`. `invite`, `notify`, `photo-check` and `erase` run with the service role key, which Supabase hands to every function on the server; it never leaves the server.

   *Check:* the function appears in *Edge Functions* and its version is the one you just deployed, not an older one that happened to be there.

**Step 4.** **Put the Brevo key in `app_settings`.** In the SQL editor:

```sql
insert into app_settings (key, value) values
  ('BREVO_API_KEY',     'xkeysib-your-key-here'),
  ('BREVO_SENDER',      'hello@your-domain.org'),
  ('BREVO_SENDER_NAME', 'Your Church')
on conflict (key) do update set value = excluded.value;
```

   That table has row level security on and no policy granting anybody access, so only the server can read it. It is not in the repository and never will be.

**Step 5.** **Set the sign-in redirect.** *Authentication → URL Configuration*. Set *Site URL* to your address, and add `https://your-address/join` and `https://your-address/new-password` to the redirect allow list. Get this wrong and invitations and password links arrive but land nowhere.

**Step 6.** **Turn on custom SMTP** for password resets, as in Part 6.

**Step 7.** **Point the website at the new project.** On the host, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, then **redeploy**. Changing a setting alone does nothing: these are read at build time, so a saved setting with no redeploy leaves the old project connected.

**Step 8.** **Create the first account by hand.** There is no public sign-up, which leaves the first account a chicken and egg problem. In *Authentication → Users*, add a user with your email and a strong password, and tick *Auto Confirm User*. Then open `supabase/seed/01_make_me_the_first_director.sql`, change its two lines (your email and your church's name), and run the whole file in the SQL editor.

**Step 9.** **Prove the rules before real names go in.** Sign in as somebody with the least access, an Explorer, and try to reach what they should not: another person's conversation, the member list, the admin screens. The rules are enforced by the database rather than by the screens, so this is a real test. `docs/examples/prove-the-rules.sql` does the same thing faster.

**Step 10.** **Send one real invitation to yourself** and complete it end to end: receive it, choose a password, get approved, land in the app. Only then invite anybody else.

> **GOOD TO KNOW** · What "working the same" means, concretely
>
> After step 10, all of this should be true on the new project: an invitation arrives within a minute; the three roles get three different messages; a password reset arrives; an Explorer cannot see another Explorer; a Guide cannot take a sixth Explorer; deleting an account frees the address; and the app installs on an iPhone from Safari. If any one of those is false, stop and fix it before the next step rather than after.

## 8. Every setting, in one place

### On the website host

| Name | What it is | Required |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your project's address. Public by design. | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The publishable key. Public by design; the security rules are what protect the data. | Yes |
| `CANONICAL_HOST` | The address the app treats as its real home, comma separated if there is more than one. What lets the app warn somebody who installed from a temporary address. | Recommended |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Only if you add push notifications later. | No |

> **IMPORTANT** · Never
>
> The service role key must never appear on the website host, and never in anything whose name begins `NEXT_PUBLIC_`. That key bypasses every security rule in the database. It belongs in the invite function and nowhere else.

### In the database, in `app_settings`

| Key | What it is |
| --- | --- |
| `BREVO_API_KEY` | The API key. Without it, invitations fall back to Supabase and its two-an-hour ceiling. |
| `BREVO_SENDER` | The address invitations come from. Must be on a domain Brevo has verified. |
| `BREVO_SENDER_NAME` | The name people see, for example your church's name. |
| `SITE_URL` | Where invitation links point, if it differs from the site's own idea of itself. |
| `BREVO_INVITE_TEMPLATE_ID_DS` | Optional. A Brevo template for Explorers, instead of the built-in message. |
| `BREVO_INVITE_TEMPLATE_ID_DM` | Optional. The same, for Guides. |
| `BREVO_INVITE_TEMPLATE_ID_ADMIN` | Optional. The same, for Directors. |
| `BREVO_INVITE_TEMPLATE_ID` | Optional. One template for every role, used only when no per-role template is set. |

Any of these may instead be set as a secret on the invite function; the function checks its own secrets first and the table second. The table is easier to change without a redeploy.

### In the edge functions' secrets

*Edge Functions → Secrets* in Supabase. `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are put there by Supabase itself.

| Name | For | What it is |
| --- | --- | --- |
| `BEACON_ALLOWED_ORIGINS` | `invite`, `places` | Your site's address. Both functions then refuse requests from any other site. Recommended. |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | `notify` | Only for alerts on a phone when the app is closed. The public key also goes on the website host as `NEXT_PUBLIC_VAPID_PUBLIC_KEY`; the private one never does. |
| `PLACES_NEAR` | `places` | Optional. A point near the church, `latitude,longitude`, so nearby places come first. |
| `PLACES_USER_AGENT` | `places` | Recommended. Your app's name and a contact address, so the place search knows who is asking. Without it every copy of the app sends the same name, and one heavy user could get that name refused for all of them. |
| `PLACES_PHOTON_URL` | `places` | Only for heavy use: the `https://` address of your own Photon server instead of the public one. |

### In the code

| Where | What |
| --- | --- |
| `lib/brand.ts` | `APP_NAME` and `APP_SHORT_NAME`, the app's name everywhere a member reads it; `SOURCE_URL`, where its source is, which the licence requires a changed copy to offer (Part 7). |

### DNS, at whoever sells you the domain

| Purpose | What to add |
| --- | --- |
| The website | The records your host gives you when you add the domain to the project. |
| Email authentication | The DKIM and SPF records Brevo gives you when you add your sending domain. Without them, invitations land in spam. |
| DMARC | Optional but worth it once the two above are verified. |

## 9. The database and its rules

Every privacy promise this app makes is kept by the database, not by the screens. That distinction is the whole security design: a screen can be bypassed by anybody who opens the developer tools, and a database rule cannot.

### The rules that must never break

| Rule | Kept by |
| --- | --- |
| Nobody can change their own role. | A trigger that rejects the change, and a saved profile that always writes back the role it read. |
| An Explorer sees only themselves. | Row level security on every table, scoped by church and by pairing. |
| A Guide sees only the Explorers paired with them. | The same. |
| A Guide carries at most the church's own number of Explorers. | A trigger that counts, because a limit across rows cannot be a constraint. |
| The root senior account cannot be removed. | The discipline check, refused before anything happens. |
| A removal is always recorded. | A log written before the deletion, which outlives the person it describes. |
| A change to somebody's details is visible to their Guide. | An append-only table with no write policy at all, filled by a trigger. |
| Nothing new is readable by a signed-out visitor. | A check that fails the build if any table grants anything to anonymous. |
| Only an approved, unsuspended member can publish a post. | The write rule on the posts table, which also pins the author to whoever is signed in and the church to their own. |
| A Director may take down any post in their church. | The delete rule, scoped to churches that Director actually leads. |
| Counting messages never exposes one. | The counting runs inside the database and returns totals. No message, and no name, ever leaves it. |
| Only members of a guild can read or write its board. | A definer function that checks membership and refuses anybody else. The tables themselves grant nothing to anybody. |
| A guild board never publishes who is in the guild. | The function returns *You*, *A Guide* or *A fellow Explorer*, and no identifier at all. |
| Reporting a guild post never reveals its author. | The browser sends a post, not a person. The author is resolved inside the database and never returned. |
| A reported post survives being deleted. | Its text is copied into the report when the report is made. |
| Only leadership of that church can take a post down. | `leads_church`, which also covers a senior leader set over several congregations. |
| The security audit is leadership only. | A definer function that refuses anybody else. The table has row-level security on and every grant revoked, so the function is the only way in. |
| An unapproved account cannot approve itself. | The same trigger that pins roles. The one exception it allows, claiming an invitation, cannot set approval, only church and role, and only from an unexpired invitation addressed to that account's own email. |
| A reply can only quote a message from the same conversation. | A key on a message and its conversation together, so the database itself refuses a quote from anywhere else. |
| Nobody sends a message already marked edited, read or deleted, or a file with a made-up time. | Column grants: a browser may write only the columns the app writes. Everything else is set by the database. |
| Only the two people in a conversation see its reactions, and nobody writes one directly. | Row level security on `message_reactions`, no write grant at all, and `react_to()` checking the person, the conversation and the six in one place. |
| Taking a reaction back tells only the two people. | It empties the row rather than deleting it: the live feed sends a deletion to every signed-in subscriber in every church, and an update only to the two. |
| A file's stored path cannot become a different request. | The database accepts only `<conversation>/<random id>`, and `lib/live/storage-path.ts` refuses an unsafe path in the browser before any link is made. |
| Nobody sends more than ten files, or changes thirty reactions, a minute. | Pace rules inside the database, beside the forty-messages one. |

> **IMPORTANT** · The last six rows come with migration `20261001120000`
>
> A database that has not had it does not have them, and its conversation does not offer replies or reactions. Run the migration: it moves no data, only adds empty tables and rules, and it brings all six.

### The blog error, and what it actually was

Worth writing down, because it was diagnosed wrongly twice and each wrong fix looked plausible.

Publishing a post failed with `new row violates row-level security policy`, which reads exactly like a refusal to write. It was not. The app saves a post and asks for its id back in one statement, and the database applies the **read** rule to the row it is about to hand back. The read rule called a helper that looks the post up by its id, and that helper runs on a snapshot of the database taken before the row existed. So it looked for the post, could not find it, and refused to return to the author the very row it had just accepted from them.

The fix is to answer the author's own case from the row itself rather than by looking it up: the post is yours if its author is you, which needs no lookup and is true for a row nothing can see yet.

Two things made this hard to see. The message names the write, and the same insert works perfectly if you do not ask for the id back. It was proved by doing exactly that, and by widening the write rule to allow everything and watching it fail anyway.

### Deleting an account, and why it used to fail

Worth stating because it is the kind of bug that hides for months. The `profiles` table hangs off the authentication table, and deleting a profile does *not* delete the account behind it. A cascade only runs one way.

So a removed person kept a working login that resolved to nothing, and their email address could never be invited again, because the check that refuses a duplicate invitation looks at the authentication table, which still held their row. Only deleting there frees the address, and that is what the app now does everywhere a member can be removed.

### Migrations are named by time now

The early files are numbered `0001` to `0049`. Everything since is named `YYYYMMDDHHMMSS_`, and new ones must be too.

This is not tidiness. Migrations run in filename order, and `0050_` sorts **before** `20260829…`. A migration numbered today would run before the tables it depends on. On a machine where the database already exists nothing at all would happen; a database built from scratch would fail. There is a check that refuses a `00NN_` file above the closed series.

Two more things about migrations, both learned here:

- **Never edit one that has already been applied.** Editing the file changes nothing in the database and quietly makes a fresh environment differ from production. Add a corrective migration instead. (Editing one that failed on a syntax error and never ran is fine, because nothing has it yet.)
- **The version recorded in the database does not match the filename.** Migrations applied through the tooling are stamped with the time they were applied. Do not read the two as if they line up; check whether the objects exist instead.

### Photographs, and what they carry

A photo from a phone is two to four megabytes, and a conversation shows it a few hundred pixels wide. Every one of those megabytes is paid for twice, once to store and again on **every single view**, because a private file is fetched through a fresh signed link that no cache will keep.

So a photo is made smaller before it is sent: sixteen hundred pixels on its longest edge, which nobody can tell apart on the screen it is read on. Measured in a real browser on a real 4032-pixel photograph: **82% smaller**. Fifteen of the sixteen files a real church had sent each other were photographs averaging 2.3 MB, so this is most of the storage bill and most of the traffic.

> **IMPORTANT** · It also removes where the picture was taken
>
> A phone writes the exact coordinates into a photograph, usually somebody's home. Sending a picture of a Bible page to a Guide should not tell them where you live. Re-drawing the image keeps the pixels and drops every tag, so the privacy fix and the saving are the same line of code. The conversation says so above the message box, and so does the privacy notice.

> **IMPORTANT** · And from PNG and WebP pictures too, since 1 October 2026
>
> A small picture is not worth re-drawing, so until then a PNG or WebP under 400 KB went out exactly as it was, location and all. Their metadata is now cut out at the byte level, whatever their size, and the picture itself is untouched (checked by opening a stripped picture in Chromium). A HEIC photo still goes as it is. Safari on an iPhone is thought to convert one to JPEG before sending, which would remove the location, but that has not been checked here; what to do about HEIC is one of the founder's open decisions.

**A photograph is shown, not named.** A picture sent into a conversation draws as the picture, tappable for the full size; a voice note draws as a player. Anything else is a filename, which is right for a study sheet. The sample side had done this for months and the live conversation had not, so somebody who learned the app in the tutorial signed in, sent their Guide a photo, and got `20260901_110714.jpg`.

Pictures further up a thread are not fetched until they are scrolled to, and a voice note downloads nothing until it is played. That is not politeness: a private file is fetched through a signed link no cache keeps, so a conversation with thirty photographs in it would otherwise download all thirty to show today's message.

> **NOTE** · Why a conversation takes no video
>
> A minute of video is about four hundred shrunk photographs, and it is paid for again on every view. So a conversation takes no video: put it on YouTube and share the link; the composer says so. A blog post or an announcement may carry one short clip, 50 MB at most (see "Photos and a short video"). [What it costs](./WHAT-IT-COSTS.md) has the arithmetic.

**Files reach the server in three places, all within the same 10 MB limit and none of them video:** a **conversation**, because the two people are rarely holding their phones at the same moment and the file has to wait somewhere; a **study handout**; and, since 25 September 2026, a **resource**, because files in Resources should be easy to add and easy to share. A file saved under *On this device* in My Files still never leaves the phone that saved it, unless its owner shares it through the phone's own share sheet.

**A voice message is a file like any other**, kept in the same private store under the same rules, and recorded in the first of `.m4a`, `.webm` or `.ogg` that the browser can make. A phone that cannot play the format it arrives in, such as an older iPhone given a `.webm`, is offered the file instead.

### When the code is newer than the database

The website and the database are updated separately. A push reaches the site in minutes; the database changes only when somebody runs the new migration, and a church may choose not to. So **a screen that needs something new from the database must keep working without it.**

The conversation is the example. Without migration `20261001120000` it keeps its words, photos and live refresh exactly as before, and Reply, reactions and the microphone are not offered, rather than offered and refused. Once the migration has run they appear by themselves. `lib/live/not-yet.ts` tells "that table is not here yet" apart from a real failure such as a dropped signal, which is still reported, and `tests/the-chat-works-before-its-database-update.mjs` holds it.

A copy built from the repository has it from the start.

### Backups

Two scheduled jobs live in the repository. Both are free on a public repository, and both need their secrets set before they do anything:

- **Keep awake** pings the database daily, so a free project is never paused for inactivity.
- **Backup** takes an encrypted copy weekly.

> **IMPORTANT** · Two things about backups
>
> **A backup nobody has restored is a rumour.** Restore one into a scratch project once, before you need it. The job has never been proved by a real restore.
>
> **Never let an unencrypted dump reach the repository.** Files attached to a job on a public repository can be downloaded by anyone on the internet. Encrypt before upload, or do not produce the file.

### The signed-out role holds nothing

Supabase gives the anonymous role every privilege on every new table, and Row Level Security is what takes it back. An audit on 1 September found thirteen policies written with no `TO` clause, which means they applied to everybody including a visitor who has not signed in, and about twenty tables still carrying the default grant.

**Nothing was leaking.** Every table was probed as that role and every one returned nothing, because each of those policies compares something against `auth.uid()`, which is empty when nobody is signed in. But that is safety by arithmetic rather than by design: the anonymous key ships inside the JavaScript that every visitor downloads, and the next policy written as `using (is_published)` would have opened its table to the internet while looking perfectly reasonable in review.

So the signed-out role now holds no table privilege at all, every policy names the roles it is for, and an event trigger takes the grants off any table created from now on, in the same way one already locks down new functions. A new table arrives with Row Level Security on and no grants.

### The bytes get the same boundary as the rows

Two storage rules matched on the folder name alone, so any signed-in account could list and download every lesson file and every avatar in the instance, whatever church it belonged to. The table describing those files was correctly scoped by church the whole time; only the files were not. Both are now scoped through `can_access_church`, which still lets senior leadership see the churches they oversee.

**A path one person writes must not become a request in another person's browser.** To show a photo, the viewer's app asks the file store to sign the file's path, with the viewer's own sign-in, and the storage library puts that path into the address as it is. The path is written by whoever sent the file. Until 1 October 2026 nothing checked it, so a crafted path such as `../../auth/v1/logout` could have signed the other person out of every device each time they opened the conversation. The security review of that day found it. The database now accepts only the shape the app writes, and every link the app makes to a stored file, in every bucket, refuses a path that a browser would read as anything more than a name.

> **IMPORTANT** · A deleted account and its pictures
>
> Deleting a row from `storage.objects` does **not** delete the image. Supabase refuses direct deletes from that table on purpose, because the row is only metadata and removing it strands the file rather than removing it. A first attempt at this shipped as a database trigger, which could never have worked and reported success anyway. Clearing somebody's files has to go through the Storage API, from the app, **before** the account is deleted, because afterwards nothing can say which church the files belonged to.

## 10. What it costs

**Each church pays for its own copy**, under its own accounts: a Supabase
project for the database, sign-in and files, and a Vercel project that serves
the app. Its data, its bill and its decisions stay its own.

**It can cost nothing.** Supabase's free plan and Vercel's Hobby plan run a
small church. The free plan has two gaps, and both are answered:

- **Pausing.** A free project is paused after about seven quiet days. On
  Vercel the app wakes its own database every day with nothing to set up
  (`vercel.json` calls `/api/keep-awake`). On another host, switch on
  `keep-awake.yml` or call that address from the host's own scheduler.
- **Backups.** The free plan keeps none. Switch on `backup.yml` for a weekly
  encrypted copy, and keep the passphrase somewhere safe offline.

Vercel's Hobby plan is for non-commercial use only.

**Supabase Pro is about ₱1,710 a month** ($25 plus 12% tax in the
Philippines). It brings no pause, daily backups, and allowances a single church
is unlikely to outgrow.

**Traffic is the meter that moves, not storage.** A private file is
downloaded again on every view, which is why photos are shrunk before sending
and why a conversation takes no video.

**Free or paid: one switch.** The app is set up for the free plan, and that
needs nothing. Each person may keep 200 MB of resources and handouts, and
200 MB of photos on posts. A church that pays for a bigger Supabase plan runs
one line in the SQL editor (`HOSTING_PLAN = 'paid'`, in
[WHAT-IT-COSTS.md](./WHAT-IT-COSTS.md)), and each person's room becomes 2 GB.
The size of a single file stays the same on both plans.

**Leaders can see how full the church is.** In **Settings, Church**, the
**Space and plan** card shows the records and the files against the plan's
limits. It turns amber at 70% and red at 90%, and says what to do. It shows
totals only, and only Admins and Executive Directors see it.

**Keep your own copy of the data.** Supabase's daily backups on Pro can be
restored but, on current projects, not downloaded. Before moving to the free
plan, make a copy with `pg_dump` and keep it somewhere private.

[docs/WHAT-IT-COSTS.md](./WHAT-IT-COSTS.md) has the plans side by side, when
to upgrade, and the steps to create, budget for and secure your church's own
copy.

## 11. Data protection

Somebody will eventually ask what the law requires of a church running this, and the answer starts with one fact.

**This app holds sensitive personal information.** Under the Philippine Data Privacy Act (RA 10173) a person's **age**, **marital status** and **religious affiliation** are all sensitive, and this app records a birthday, a life status, and the whole of somebody's participation in a church. Membership is a religious affiliation, so every row is sensitive whether the column looks it or not.

That raises the standard in four ways: consent has to be **express** rather than implied, a **Data Protection Officer** is expected, the church must **register with the National Privacy Commission** once it passes a thousand members, and the penalties for getting it wrong are higher.

**[docs/DATA-PROTECTION.md](./DATA-PROTECTION.md) is the map**: every table that holds anything about a person, why it is there, who can read it, how long it stays, and which company holds it. It also lists what is still missing, and the list is the point of the document.

### What the conversation added, 1 October 2026

- **A voice message** is a recording, kept and protected exactly like a photo in the conversation: only the two people can play it, and it goes when its sender removes it. The microphone is asked for only when somebody taps to record, and released when they stop.
- **A reaction** is seen by the two people, like the conversation itself.
- **Playing a shared YouTube or Facebook video** loads that company's player, and only when Play is tapped. From that tap the company sees the browser play the video, as on its own site. The privacy notice now says so, and `docs/DATA-PROTECTION.md` lists them as separate controllers rather than processors.

### Unsent messages, 24 December 2026

- **An unsent message is kept for the person who wrote it, and goes when they sign out.** It stays on that device and is never sent anywhere. Until this date it was kept under the conversation alone, which both people share, and signing out left it: on a phone two people both used, one could have opened the other's unsent words. Now the writer's account is part of its name, and signing out, or another account signing in, removes it (`lib/drafts.ts`, `lib/reading-place.ts`).

### The Sabbath program, 2 October 2026

- **A program leaves the device it was made on only when its maker chooses**: in a file or picture they download or share, or when they press **Post it**. Nothing else sends it anywhere, and a check fails the build if the tool itself ever talks to the database or the network (`tests/a-sabbath-program-is-a-word-file.mjs`).
- **A posted program is an ordinary post**: a row in `posts`, with the sender's name, for the audience they chose, read by the same rules as every other post and taken down the same way, from your blog in Home. It needed no new table and no migration.
- **Notes for the platform never leave the device by the app's own hand.** The picture and every post are the congregation's copy, which has no notes; the same check proves it of the picture by recording every word it draws.
- **A program shared with somebody is kept on their phone**, the most recent 20, so This Sabbath opens with no signal. It is what the post already showed them, kept under their own account.
- **The file names the program, not its author.** Its author field says the app's name, because a program gets forwarded.
- **A shared computer keeps each account's list apart.** Signing out does not delete them; clearing the browser's site data does.

### Evangelistic meetings, 2 October 2026

- **The same rules as the Sabbath program**: kept on the device under the account that made them, sent nowhere unless somebody downloads, shares or posts them, and a posted series is an ordinary post. The same kind of check holds it (`tests/evangelistic-meetings-are-yours-to-shape.mjs`).
- **A block marked Team only never leaves the device by the app's hand.** It is in the team's copy of the Word file, which the person chooses to download, and in nothing else: not the picture, not a post, not the shared copy. The check proves it of the picture by recording every word drawn.
- **A series shared with somebody is kept on their phone**, the most recent 20, to read with no signal.

### The progress report, folders and the account copy, 2 October 2026

- **The progress report reads nothing new.** A Guide's is built from what their sign-in could already read about the Explorers they walk with; leadership's from every Explorer's stage and its history, which leadership could already read, and nothing from inside a pairing. No rule was added or widened. Its notes are kept on the device, per account and per period, and leave only in a Word file or text somebody chooses to take (`tests/a-progress-report-counts-what-happened.mjs`).
- **Sabbath programs and evangelistic meetings now have an account copy**, in `office_plans`, on a database that has had migration `20261002150000`. Each row is one program or series and is readable and writable only by the account that made it: four owner-only rules, nothing for a signed-out visitor, and nothing for leadership. It holds what the device holds, including **Team only** blocks and platform notes, because it is the founder's own copy. A deletion keeps a row with its content emptied, so another device does not bring the program back. Limits keep the database from being anybody's free storage: each plan up to 200 KB, and per account up to 200 plans, 1000 rows and 10 MB in all (migration `20261003120000`, which also lets only an approved member keep one). A real 31-night series is about 55 KB. The app keeps a plan over 150 KB on the device rather than sending it. Deleting the account deletes them.
- **A calendar file holds what is shared only**, never a Team only block or a platform note, and is made on the device. **Google Calendar** is the one button here that sends anything to another company: tapping it opens Google Calendar with the night's name, time, place and what is shared filled in, which reaches Google as it would if typed there. The privacy notice says so.

### Terms of Use, and what was agreed, 28 October 2026

- **There are Terms of Use** at **/terms**, beside the Privacy Notice, in plain words for a church in the Philippines. Both are drafts for somebody qualified to check, not legal advice.
- **Joining asks two separate things.** One box agrees to the Terms of Use and the Privacy Notice, each a tap away; the other is the permission to keep sensitive information, which the Data Privacy Act wants asked on its own. Both start unticked, and joining waits for both.
- **What was agreed is recorded**: the version of each document and when, by the database's clock. Only the person can record their own agreement.
- **A changed document is asked about again.** Raise a version in `lib/legal.ts` and every member is told what changed and asked once before the app opens. Members already in are asked once after migration `20261028120000` is applied.
- **The church is named by its Director**, in **Settings, Church, Legal details**: its legal name, registered address and Data Protection Officer. Anybody can read those before joining; nothing else about the church.

### Feedback leaves the church only as a write-up, 28 October 2026

- What members send is read only by the church's Directors and Executive Director, as before.
- Anything handed on to a developer, a GitHub issue or an AI tool is a reviewer's write-up, built without the member's words, name or contact, and scrubbed of email addresses and phone numbers. Nothing is handed on before somebody has written it up.
- The member sees the status of what they sent, never the write-up. `docs/FEEDBACK.md` has the whole journey.

### Deleting reaches everyone, 17 November 2026

- **When a Guide or the Director deletes a study, a lesson or a resource, it
  is gone for their Explorers too.** Before this, a deletion the database
  refused could look as if it had worked, and the Explorer kept seeing it.
- **If something cannot be deleted, the app says so.** Every delete now
  checks that a row really went.
- **An appointment called off leaves the list at once.** It stays in the
  Appointment record, with who called it off, for both people.

### The notice, checked against the law, 19 November 2026

The Privacy Notice was checked item by item against what RA 10173 section
16(b) and the GDPR's Article 13 say a notice must give. Five things were
missing and are now in it:

- why each thing is kept, and which part of the law allows it;
- what a person must give (a name and the invited email; everything else is a
  choice);
- that no decision about anybody is made by a computer alone;
- what protects information kept abroad, and that the church stays
  responsible for it there;
- two more rights: to have information blocked while a question is settled,
  and to claim damages for harm (section 16(f)).

**Members under 18 have a notice of their own**, at **/privacy/young**, in
short sentences and everyday words. The National Privacy Commission's
Guidelines on Child-Oriented Transparency (No. 2024-03) say one notice for
adults and children is not enough. Every promise in it is also in the full
notice, and a check keeps the two saying the same.

**Everybody was asked to agree once more** (version `2026-11-19`), with what
changed shown first. The Terms of Use now say that a member living outside the
Philippines keeps the protection their own country's law gives them.

`docs/DATA-PROTECTION.md` has a table: each thing the law asks a notice to
give, the section that asks for it, and where the notice gives it.

### Asking for a copy of your own information

Anybody signed in can download everything the app holds about them, from **Profile → A copy of your information**. No reason is needed and nobody has to approve it. The file is JSON, which is the form both laws ask for so it can be carried somewhere else.

**It is built from what that person could already read.** There is no privileged path assembling "everything about member X", because that is one mistake away from handing somebody a stranger's conversation, and the file would look the same either way. Proved against the live database: reading every message as one Explorer returned three, all theirs, and none from a conversation they are not in.

**Three things are deliberately left out, and the file says so on its front page:** a safeguarding report about them, a Guide's private notes, and the record of approvals and removals. A report names whoever raised it, and this app promises that person the one they reported is never told; handing it over would break that promise and could put somebody at risk. Both laws allow an access request to be limited where answering it would identify another person who has not agreed.

The file names each exclusion, gives the reason, and says to write to the Data Protection Officer, who can weigh a particular case. That is the difference between an omission somebody was told about and one they were not.

The two largest gaps today:

1. **The privacy notice is a draft.** `/privacy` in the app is written and reachable from Settings, with the church's name, the DPO's contact, the hosting region and the retention periods marked as blanks. They cannot be guessed, and a notice with a plausible wrong name on it is worse than one that admits it is unfinished.
2. **Nobody has decided the retention periods.** Everything except the 30-day library record is kept because nothing deletes it, not because a period was chosen. The privacy notice has a blank waiting for the answer.

> **CAUTION** · This is the factual half, not a legal opinion
>
> An engineer can say what the app collects and who can see it. Whether that satisfies a regulator is a question for a lawyer, and neither the document nor this section is legal advice. What they do is give a lawyer the map they cannot produce themselves.

## 12. When something breaks

| What you see | What it usually is | What to do |
| --- | --- | --- |
| "This invitation link has expired or has already been used" | A newer invitation was sent to the same address, which switches off the older one. Or somebody already opened it. | Ask them to use the newest email. If unsure, press Re-send and tell them to use only what arrives after that. |
| "Wrong e-mail or password" with the password from the invitation | The password in an invitation works for three days after it was sent (seven from 29 September 2026, three since 3 October 2026). It is three words and a number joined by dashes, such as `harbor-acorn-river-48`: typed without the dashes, it will not work. After that it is replaced with one nobody knows, on purpose, so an old e-mail cannot be used to get in. | They tap **Send me a link to set my password** on the sign-in page and choose their own. If they never signed in at all, you can also press Re-send. |
| The invitation email arrives empty | A template using a field the mail system cannot resolve. It abandons the whole message and sends a blank one, and nothing anywhere reports an error. | In a Supabase template, keep to `{{ .SiteURL }}` and `{{ .TokenHash }}`. Never `{{ .ConfirmationURL }}`: it points at Supabase's verify endpoint, which spends the token on any GET, so a mail scanner burns the link before the reader taps it. |
| No invitation arrives at all, and Brevo's log is empty | The key was refused before a send was recorded. Almost always the IP restriction, occasionally a key of the wrong type. | Check the IP setting on *both* API and SMTP keys. Then confirm the key was made under *SMTP & API → API keys*. |
| "one message per address per minute" | Working as intended. A second message to one address inside a minute is held back. | Wait the number of seconds shown, then press Send once. |
| Two invitations arrive and the second looks blank | Gmail collapses a later message that resembles an earlier one in the same thread behind "Show quoted text". | Expand the quoted text. The three roles now have three different subject lines, which prevents most of this. |
| "already has a Hope Beacon account" | That address finished a sign-up before, possibly at another church. | If they are in your church, change their role from the member list. If they have genuinely left, delete the account, which frees the address. |
| The install button does nothing on an iPhone | Not Safari. Chrome, Firefox, Edge and in-app browsers cannot install on iOS. | Tap **Open this page in Safari** on the card, then Share, then Add to Home Screen. If that button does nothing, the browser refused the handoff: use its ••• menu instead. |
| The icon opens Safari with an address bar | What was added is a bookmark from before the fix. | Delete the icon and add it again from Safari. |
| A Sabbath program has gone, or is not on another device | Programs are kept in the browser where they were made, under the account that made them. Another phone, another browser, another account, a private window or cleared site data each start with none. | Open the same browser on the same device, signed in as the same person. Keep the ones that matter by downloading them. |
| An Explorer cannot see a program their Guide posted | It went to the people that Guide walks with, and this Explorer walks with somebody else; or it is still a draft in your blog (Home, Blog). | Post it again for **Everyone in the church**, or ask their own Guide to post one. |
| This Sabbath is empty with no signal | The phone keeps a program once it has opened This Sabbath with a signal after the program was posted. | Open This Sabbath once with a signal, the day before. |
| "This program is too long to post" | A post holds 20,000 characters. A whole day with long announcements can pass it. | Shorten the announcements, or share the Word file or the picture instead. |
| A note is missing from the Word file | The Word file was made **For the congregation**. | Under **Which copy**, choose **For the platform, with times and notes**, then download again. |
| A block is missing from a meeting's picture or post | It is marked **Team only**. The picture and posts are always what is shared. | Untick **Team only** on that block if it is for everyone, or use **Everything, for the team** for the Word file. |
| A meeting's headings print dark, not in the colour chosen | The colour is too pale to read as words on white, so it draws the lines only. | Choose a darker colour, or keep it for the lines. |
| "This copy can never update" | It was installed from a temporary preview address. | Open the real address, install from there, then delete the old icon. |
| A setting was changed and nothing happened | The two settings beginning `NEXT_PUBLIC_` are read when the site is built. | Redeploy. Saving alone changes nothing. |
| Everybody was signed out at once | The database project changed, the web address changed, or the project's signing secret was rotated. A code deploy does not do this. | See Part 7. If the address changed, people must reinstall as well. |
| "Your account is not ready. JWT expired." | Fixed on 26 August 2026. A sign-in lasts one hour unless the app trades its refresh token for a new one, and nothing did, so everybody was signed out an hour after signing in. | Nothing to do. A session now lasts until somebody signs out, and coming back to the app re-checks it. |
| A stage was advanced by mistake | Advance is one tap. | **Undo, step back** beside it. Recorded as a correction, and the Explorer never sees their stage either way. |
| A Guide cannot take another Explorer | They are at the church's limit, five by default. | Pair with another Guide, recruit one, or raise the limit in Church settings. Do not raise it to solve a shortage of Guides. |
| The whole left column is invisible on a dark theme | Fixed on 26 August 2026. The page background was not being themed, so light text landed on a light page. | Nothing to do. |
| A Guide cannot be given another Explorer | They already have five. The database refuses a sixth. | Pair with a different Guide, or recruit one. Do not raise the cap to solve a shortage of Guides. |
| "permission denied for table *something*" | **Not** a permissions rule that needs loosening. A rule that refuses somebody shows them nothing; it does not produce this message. This one means the request reached the database with nobody signed in. | Sign out and back in. If it keeps happening, it is the session, not the rule. See the row below. |
| Signed out after switching tabs, or after opening the app on a second device | Fixed on 28 August 2026. Two copies of the app raced to renew the same session, the loser was told no, and it threw the good session away rather than looking again. | Nothing to do. Signing in now lasts until somebody signs out on that device. |
| A blank box where an icon should be, on an Android phone | Fixed on 28 August 2026, and again on 31 August. A character that looks like an emoji but comes from a symbol block is drawn only if the phone's font happens to include it. Apple's does; Android's does not. | Nothing to do. Controls are drawn as pictures now, and a check refuses the characters. |
| A pop-up runs off the bottom or the side, but only in portrait | Fixed on 28 August 2026. | Nothing to do. |
| An invitation was accepted but the person never appeared in Approvals | Fixed on 29 August 2026. Somebody who already had an account got a recovery link instead of an invitation link, and a recovery link does not carry the church and role across. They existed with no church, visible to nobody. | Nothing to do for new ones. Anybody already stuck in that state was repaired when the fix was applied. |
| "You do not have permission to do that" when adding to the library | Fixed on 1 September 2026, and it was never about permission. The app saved the resource and asked the database for it back in the same breath, and the read rule could not recognise a row that did not exist a moment ago. It is the same fault as the blog error in Part 9. | Nothing to do. Anybody in the church can add a link now, Explorers included. |
| A card I used to scroll to has disappeared | Nothing was removed. Six rooms now open in folders, and the card is in one of them: the drop-down at the top of the room lists them all. | Tap the drop-down and choose the folder it belongs to. The room remembers your choice, so it will open there next time. |
| A link took me to a room but not to the card I pressed for | Fixed on 31 August 2026. Links that pointed at a card by name were pointing at something a folder might not be drawing. | Nothing to do. Those links now name the folder as well, and old ones are translated. |
| A study cannot be written on a phone or an iPad | Fixed on 28 August 2026. The Office was reachable only from the left column, which does not exist below laptop width. | Nothing to do. Office and Admin Reports are in the Menu, on the bar at the bottom of every phone and tablet screen, and down the left on a computer. |
| Reply, reactions and the microphone are not in the conversation | The database has not had migration `20261001120000`. Working as designed: the conversation keeps everything else. | Nothing, or run that migration to switch them on (Part 9). |
| No microphone, on a database that does have the update | The browser cannot record here: the page is not on its real `https://` address, or the browser is too old to record. | Open the real address in a current browser. Typing still works, and so does attaching a recording. |
| "The microphone is switched off for this app" | The browser was once told no, and remembers. | Allow the microphone for this site in the browser's settings, then tap the microphone again. |
| "You are reacting faster than the app allows" or "sending faster than the app allows" | A pace rule: thirty reaction changes, ten files or forty messages a minute. Set to stop a script, not a person. | Wait a minute. |
| A voice message offers a file instead of playing | It was recorded in a format this phone cannot play, such as a `.webm` on an older iPhone. | Open the file, or update the phone. |
| A Sabbath program or a series made on the phone is not on the laptop | The database has not had migration `20261002150000`, or the phone has had no signal since. The line under **Saved** says which. | Open it on the phone with a signal. If it says nothing about the account, run that migration (Part 9). |
| A Director's progress report shows no Bible studies or lessons | Working as designed. Those stay between each Guide and Explorer; leadership's report is stages only, and says so on screen. | Ask the Guide for theirs, or for its Word file. |
| The calendar shows a night twice | The night's file was opened in two different calendars, or the series was copied rather than downloaded again. | Delete the extra night by hand. Opening a fresh download in the same calendar should replace, not add. |
| Nothing happens on Add to calendar on an Android phone | The download finished but the phone has no app that opens calendar files. | Open the downloaded file from the phone's Files app, or use **Google Calendar** one night at a time. |

### Where the code lives

Written down because a church that cannot hand this to somebody else owns a liability rather than an app.

| Looking for | Open |
| --- | --- |
| The signed-out door: home, sign-in, sign-up, joining by invitation | `components/live/DoorPages.tsx` |
| The leaders' admin screen | `components/live/AdminPage.tsx` |
| A Guide's roster, and one Explorer's page | `components/live/GuidePages.tsx` |
| An Explorer's own journey | `components/live/ExplorerPage.tsx` |
| The conversation, and the small parts screens share | `components/live/shared.tsx` |
| Everything that talks to the database | `lib/live/data.ts` |
| The rules that keep the promises | `supabase/migrations/` |

All of those live screens were one file of three thousand lines called `LiveCorePages.tsx` until they were split by screen. For a while that file re-exported them; it was removed on 28 October 2026, because importing the sign-in form through it made the sign-in page download every signed-in screen with it. Import a screen from the file that holds it.

> **NOTE** · Two checks went quiet during that split, and that is the lesson
>
> They read `components/LiveCorePages.tsx` by name, so when the screens moved, ten assertions stopped testing anything while still reporting nothing wrong. One of them was a safeguarding placement check. They read every live screen now, so the next move cannot switch them off. **A check pinned to a file name is a check a refactor can silently delete.**

## 13. For an AI tool continuing this

Read this section before making a change. It states what is true, what must stay true, and the mistakes already made here so they are not made twice.

> **IMPORTANT** · `AGENTS.md` in the repository root is the working brief
>
> It is longer than this section and it is the one to open first: the two halves of the app, the product rules that outrank a request, how authorisation is arranged, migrations, the verify gate, the phone rules, and the protocol for two agents sharing one branch. This section is the summary; that file is the map. `CLAUDE.md` points at the same place.

### The shape of it

- Next.js App Router, TypeScript, Tailwind. Supabase for database and authentication. Six edge functions: `invite`, `notify`, `photo-check` and `erase`, which run with the service role key on the server, and `places` and `call-credentials`, which need none.
- The app runs with **no backend at all**, on sample data in the browser. That is not a fallback, it is a supported mode with tests that fail if it breaks. Never write code that requires the database to exist.
- The security model lives in `supabase/migrations/`. Contracts evolve by adding a migration, never by editing one that has already been applied. **New files are named `YYYYMMDDHHMMSS_`; the `00NN_` series is closed at 0049 and a new number in it would sort first and run before the tables it needs.**
- Anything privileged is a `security definer` function in the `private` schema doing its own check, with a thin `public` wrapper, every grant revoked from `anon`, and the table itself carrying row-level security **and** no grants at all. The function is the only way in.
- The code and the database are updated separately, and a screen that needs a new table keeps working until it exists (`lib/live/not-yet.ts`, Part 9).
- `.claude/agents/` holds three read-only reviewers, for security, design and licences; `docs/agents/README.md` says how to run them with any tool. Their first run, on the conversation, is recorded in `docs/CHAT-RESEARCH.md`.

### Invariants you must not break

1. No screen may let anybody set their own role. There is no `setMyRole`, and saving a profile always writes back the role it read.
2. The service role key never reaches the browser and never appears in a variable named `NEXT_PUBLIC_*`.
3. Never mint an invitation link after sending one. An account has one slot and the second mint destroys the first.
4. Removing a member goes through `remove_member_by_leader`. Deleting the profile row alone leaves the account behind and locks the address out for good.
5. Nothing in the update path may clear the browser's stored session.
6. Text a member reads carries no em dashes, calls a Guide a Guide, and does not reach for the cadences a machine reaches for.
7. `select('*')` never appears in `lib/live/data.ts`. The column list is the access control: it is what stands between a birthday and an Explorer's browser, and the return type must have no field for what you did not ask for.
8. Every room where one person can be hurt by another carries all three: a way to report it on the same screen, somebody notified by name whose job it is to look, and a record that outlives the person. Reports have no delete policy at all, deliberately.
9. A control drawn from Miscellaneous Technical or Geometric Shapes is a blank box on Android. Controls are inline SVG in `components/Glyph.tsx`. Emoji are fine; those blocks are not.
10. `dvh` for anything measured against a phone's screen, with a `vh` line beneath it for old browsers, and `env(safe-area-inset-bottom)` on anything pinned to the bottom.
11. A panel lives in exactly one subroom, and the first subroom in the list is what the room is for, because that is the one that opens when nothing is remembered. Never move an Explorer's report control out of the folder holding the conversation, and never put a Guide's church notices inside a folder.
12. One full-screen waiting state, `BeaconSplash`, drawing the app's own mark. A second one written next to the screen that needs it is how this app ended up with three.
13. A stored file path becomes part of an address only through `safeStoragePath()` or `isSafeStoragePath()` in `lib/live/storage-path.ts`. The path was written by somebody else.
14. Reactions are written only through `react_to()`, and taken back by emptying the row, never by deleting it.
15. No file carries an invisible character that reverses or hides text. Write them as `\u` escapes; `tests/no-hidden-characters.mjs` refuses the real thing.
16. A dependency under a licence not on the allowlist in `tests/dependency-licences.mjs` fails the build until somebody has read it. The third-party notices are written at each build and never committed.
17. A screen that needs a new table, column or function keeps working without it, until the migration that adds it has run.
18. The Sabbath program and evangelistic meetings never touch the database or the network themselves. Each is kept per account in the browser (`lib/sabbath-program.ts`, `lib/evangelistic-meeting.ts`) and leaves only through what its page hands it: `share`, as an ordinary post, and `store`, the owner's own copy (`lib/live/office-plans.ts`). Every property in its Word file is written in the order Word's schema gives; `tests/a-sabbath-program-is-a-word-file.mjs` holds both.
19. Whatever leaves the device by the app's hand, a post or a picture, is the congregation's copy: no platform notes. A shared program is read back as plain text, never as markup. The same test holds both.
20. An evangelistic meeting's post and picture are always what is shared, never a **Team only** block, and its colour reaches the page only as a checked six-digit colour. `tests/evangelistic-meetings-are-yours-to-shape.mjs` holds both, and holds its Word file to the same schema order as the Sabbath program's, from one shared list (`tests/_word-order.mjs`).
21. The progress report asks only for what the reader's rules already return: leadership's report never asks for meetings, lessons or follow-ups. Steps forward are net, from the stage at the period's start to the stage at its end. `tests/a-progress-report-counts-what-happened.mjs` holds both.
22. `office_plans` is owner-only on every operation, keyed by owner and item together, refuses an older update, and grants nothing to a signed-out visitor. Program screens keep working without the table. The newer copy of each item wins, and a deletion is kept as a mark. Only an approved member writes, each plan is at most 200 KB and each account at most 200 live plans, 1000 rows and 10 MB (`20261003120000`). `tests/the-office-follows-you.mjs` holds the rules and every merge case, and `supabase/tests/an-office-plan-has-a-size.sql` the limits.
23. A calendar file or Google Calendar link carries only what is shared: never a **Team only** block or a platform note. The same test holds it, and holds the file to RFC 5545 (line breaks, folding, escaping).
24. Classic is the first look, has no stylesheet, and nothing targets it; every other look's styles live in `app/themes/<id>.css`, every rule scoped to that look (a family's shared styles live once in `app/themes/<family>.css`, every rule scoped to `:root[data-ui-theme^="<family>-"]`, and its looks' ids begin with the family's), and anything a look draws of its own renders nothing unless it is chosen. `tests/the-classic-look-stays.mjs` holds the rule, `tests/e2e/the-classic-look-stays.js` holds Classic's colours, `tests/e2e/the-desktop-layout.js` walks the computer layout at three widths, top bar and desk included, and `tests/e2e/the-first-paint.js` checks which look the browser first paints. The default, until somebody chooses, is `DEFAULT_LOOK` (Classic), and anything unknown in storage is the default, `desktop` included. Classic's computer layout (rooms down the left, the light top bar) is the app's, under every look. Never edit the shared styles to make a look work. Under another look the desk's colours recolour it through the look's own `--look-*` variables set on `<body>`, each at the brightness of the look's own (`lib/room-theme.ts`, `atTheLook`), so a palette can never make the look's own colours unreadable; every look must name its ten `--look-*` colours as `#rrggbb` for that to work, which `tests/room-colours-keep-the-look-light.mjs` checks. A light background set inline must have its text colour set inline too, or both by class (`tests/text-and-ground-change-together.mjs`). Every look is photographed on the screens where writing was once too faint, and each word measured against what is actually behind it (`tests/e2e/the-words-can-be-read-in-every-look.js`, at least 3:1).

### Prove it before you claim it

```
npm run verify        # types, build, and every static check: security, privacy,
                      # licences, copy, email, install, phones, sessions, safeguarding
npm run verify:all    # the same, plus every browser walk in tests/e2e/
npm run build         # must pass before anything is pushed
```

CI runs the same command on **Ubuntu, macOS and Windows**. A green run on Linux alone is not a green build: one suite here read files with a Unix `find` and quietly checked nothing at all on Windows, and another could not start a process because `npx` is `npx.cmd` there.

> **CAUTION** · A test that passes first time has proved nothing
>
> Every check here was written alongside a negative control: break the thing deliberately, watch the test fail, then restore it. Two checks in this repository passed cleanly over the exact bug they existed to catch, and only the negative control found that out. One reported "all OK" when it had not been able to look at anything at all.
>
> If you add a test, break the code and watch it fail before you believe it.

### Mistakes already made here

- **Quoting a count without fetching first.** A stale local copy produced a number four times too large, and it reached a decision.
- **Presenting a blocked network as a design choice.** If something could not be done, say that plainly, then give the reasoning for the fallback separately.
- **Calling unverified work verified.** Pushing is not deploying, and deploying is not observing. Say which of the three happened.
- **Grepping the output of a script for "FAIL" only.** A script that crashed before printing anything looked exactly like a pass.
- **Writing a rule as a list of the cases that existed that day.** The destructive-button check held eight exact button labels, so the ninth was never looked at; its label reader allowed only letters and spaces, so every confirmation that names a person was invisible to it, and those are exactly the presses that carry out a removal. Match the thing, not the list.
- **Shipping a room before asking who is protected in it.** The guild board went out with no report route, no leadership visibility and no way for anyone but the author to delete a post, in a room that includes children. Nothing about it looked wrong on screen.
- **Trusting a filename.** The version a migration is recorded under in the database is not the name of the file it came from, and a `00NN_` name added today sorts before every timestamped one.
- **Editing a migration that had already run.** It changes nothing in the database and makes a fresh environment differ from production. Add a corrective migration.
- **Running only the checks you think are relevant.** The first full run on 1 October 2026 failed three checks. One reads committed files only, so it could not see a new migration until it was committed; the other two had simply not been run. Stage the change and run every check.
- **Trusting a tool with characters you cannot see.** Writing the code that strips text-reversing characters from file names, the tool turned the `\u` escapes into the characters themselves, and did it again in the test written to forbid them. Check the bytes.
- **Writing down how a platform behaves without checking.** A migration comment said the live feed would apply the read rule to a deletion. It does not, and a reaction taken back would have been announced to every church.
- **Treating a value one person writes as safe in another person's browser.** A file's path was checked for who may read the row, never for what the path would make the other person's app do.
- **Planning around a word the person asking uses differently.** "Migration" meant *copies of the app get everything* to the person asking and *change the live database* to the plan. Ask what outcome is wanted before planning steps around a term.

## 14. What is not finished

Stated plainly, because a plan that hides its gaps is worse than no plan.

| Item | Status |
| --- | --- |
| Whether the latest deploy is live | Unverified from here, and it has been unverified for every push. The sandbox cannot reach the site or the hosting dashboard. Needs a person with a browser: open `/version.json` on a phone and check the date. |
| The iPhone install fix on real Safari | The missing tag is confirmed in the built page. It has not been tested on a physical iPhone. |
| A restored backup | The job runs and its failure paths are tested. No restore has ever been performed. |
| Non-English wording | Eleven translations still use the old words for Explorer and Guide. Whether those names translate at all is a decision per language. |
| The guided tutorial | **Fixed.** The spotlight really was landing on nothing, on a phone, for the Guide's and the Explorer's walks: the panel reserved its clear space on the wrong side, a placement that left the target off screen still counted as done, and the ring could be drawn past the right edge of a 412px screen. All four walks now finish at 393, 412, 768 and 1280 wide. |
| The tutorial at 375px | The senior leader's walk still mis-points at one step, and only at iPhone SE width. Director, Guide and Explorer pass at every size. |
| Three photographs of deleted people | Three avatars belong to accounts that no longer exist. No rule can reach them, so no user can see them, and no rule can delete them either. They need removing from the Storage dashboard by hand. |
| Creating a new church without a developer | Possible in the database, not yet possible from a screen. |
| Bulk invitations | **Built**: pasting a list, and dragging a spreadsheet onto the screen. Suggested pairing after a batch is the part still to do. |
| The Sabbath program's Word file in Word, Google Docs and Pages | **Built**, and opened here by LibreOffice Writer and two other readers, and held to the order Word's schema gives. It has not been opened in Microsoft Word, Google Docs or Pages, and **Share the picture** has not been tried on a real phone. |
| Sharing a Sabbath program inside the app | **Built**, as an ordinary post, and walked in the sample church: a Guide posts, the Explorer they walk with reads it on This Sabbath, with the network off too, and an Explorer they do not walk with does not see it. Not yet done from a church's own app with a real sign-in, and This Sabbath's no-signal page for a real account has not been seen. |
| Evangelistic meetings | **Built**, kept on the device and shared as posts, and walked in the sample church: a Guide shapes a series, posts a night, the Explorer she walks with reads it with the network off, and one she does not walk with does not see it. Not yet done from a church's own app with a real sign-in; neither Word file has been opened in Word, Google Docs or Pages. |
| The progress report | **Built** for both halves and walked in the sample church as a Guide and as a Director. Not yet seen from a church's own app with a real sign-in, and its Word file has not been opened in Word. |
| Calendar files | **Built** and held to the standard by a check, and the walk downloads one. Nobody has yet opened one on a real iPhone, Android phone or in Outlook. |
| Beacon, Study and Focus, and the desk's colours in each | **Built**, and walked in the sample church on a computer and a phone, with every look measured against every colour for readable text. Not yet seen on Safari, an iPhone or the founder's own devices. |
| Frutiger Aero: five looks in one drop-down | **Built**, and walked in the sample church on a phone and a computer, each look measured for readable text on glass and on its gloss. Not yet seen on Safari, an iPhone or the founder's own devices. |
| The computer layout | **Built**, Classic's since 3 October 2026, and walked in the sample church at 1280, 1440 and 1920 pixels and on a phone. The live header's top bar has been seen on a real screen; a live sign-in walk does not exist yet, and Safari has not been tried. |
| Programs on every device | **Built**: the merge rules are tested case by case and the table's rules are written. Two real devices signed in to the same account have not been tried from here, because this sandbox cannot sign in to a church's site. |
| The Sabbath program in Canva | The way in is Canva's own Upload, on a free account. That Canva's free plan takes the Word file comes from search results quoting Canva's help; nobody has tried it on a real Canva account. |
| Safari and iOS behaviour | Checked at iPhone sizes in Chromium, which is not WebKit. WebKit itself is covered by `safari.yml`, which runs every suite on a real macOS machine on each push. Nothing in this app has been seen running on a physical iPhone. |
| A picture on most Guides' profiles | Almost none have set one, so the card meant to show an Explorer a real person falls back to initials. The app asks them; somebody has to follow it up. |
| Guild boards in use | The room, the report route and the take-down are built and were proved against the live database. Nothing has yet been posted on one by a real member. |
| The one-tap Safari handoff on a real device | Tested against simulated iPhone browsers. Never run on a physical iPhone. |
| Publishing a post, from a real sign-in | The rules were proved against the live database as a real account in every role, including that a draft never reaches anybody else. It has not been done through the app by a person with a password. |
| "Active" as a count of visits | Not built and deliberately so. Beacon does not record when somebody opens the app, and the screen says what the number does mean instead of implying otherwise. |
| The new conversation on a real iPhone, and with a screen reader | Not tried. Checked in Chromium at phone and computer sizes, with a pretend microphone. |
| What else other open-source chats do well | A "New messages" line, an offline line and more, each traced to the file it would change, in `docs/CHAT-RESEARCH.md`. |

### Bulk invitations, as built

Inviting twenty-five people one form at a time is not a workflow. The design was three stages so each could ship on its own; the first two are done and the third is not.

| Stage | What it does | The rule it must not break |
| --- | --- | --- |
| **1. Paste a list**, built | Paste any number of addresses, choose one role for the batch, see every row parsed in a preview, then send. Each row reports its own result. | Nothing is sent until the Director has seen the preview. Duplicates, malformed addresses and people who are already members are flagged before sending, not after. |
| **2. Drop a file**, built | Drag a spreadsheet onto the screen. The app finds the email, name and role columns and shows what it found. | Detection is always shown and always correctable. A mis-read role column would invite twenty-five people as Directors, and that is not a mistake you can take back. |
| **3. Suggested pairing**, not built | After a batch of Explorers, propose which Guide takes whom, and show the whole proposal for approval. | The cap of five is respected, and nobody is ever paired silently. A pairing is a relationship between two people, not a row in a table. |

> **NOTE** · The one sentence to keep
>
> The app's limit is not servers, it is Guides. Everything about running this well follows from that: recruit a Guide, train them, pair them with up to five people, and watch the number of Explorers waiting for one.

Open Sentry Beacon is free software under the MIT License. This handbook contains no keys, no passwords and no member details, and is safe to share.
