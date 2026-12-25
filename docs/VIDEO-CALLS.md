# Video calls in the chat

**For the developers who keep Hope Beacon, and for a church deciding whether
to switch calls on.** This explains who may call whom, what is kept and what
is not, and where each rule lives. A rule on a screen is a convenience; the
database is what holds it.

---

## Who may call whom

| From | To | Allowed |
|---|---|---|
| A Guide | their own Explorer (an active pairing) | Yes |
| An Explorer | their own Guide (an active pairing) | Yes |
| An Admin or Executive Director of the church | a Guide in that church | Yes |
| A Guide | an Admin or Executive Director | **No.** The Guide sends a *request*, and the church's leaders are told. A leader then calls. |
| An Admin or Executive Director | an Explorer | **No.** Calls with Explorers stay inside the pairing. |
| Anybody | somebody outside those lines | No |

"Admin" here means whoever manages the Guide's church (`manages_church`): its
Admins, and the Executive Directors who oversee it.

## Off until a church switches it on

- **Calls are off for every church** until one of its leaders switches them on
  in the church settings.
- **Nobody under 18 is in a call** unless both of these are true:
  1. a Director has recorded their guardian's consent (the same record the
     rest of the app uses for minors), and
  2. the church has separately switched calls on for minors.
- **An Explorer whose birthday was never recorded counts as under 18** for
  calls. Nothing shows they are an adult, so they need the same consent and
  switch until a birthday is recorded. (The MINOR badge elsewhere in the app
  still treats an empty birthday as an adult; a badge shown wrongly is a
  nuisance, a call is not.)
- A minor in a call is told, on the call screen, that the call is logged.
- A suspended account cannot call or be called.

## Where a call is offered

The phone button in the conversation is always there while calls are on. Since
25 December 2026 a voice call is also offered in two other places: beside an
agreed appointment, from an hour before it to an hour after, and beside the
first sentences a Guide is given after a long silence. Neither is drawn where
the rules above would refuse the call, so nobody is offered one that cannot go
through. The database still decides when it is pressed.

## What is kept, and what is not

| Kept | Not kept |
|---|---|
| A **call log**: who called whom, when, whether it was answered, how long it lasted, video or voice only, and whether a minor was in it. Nobody can delete a row, through the app or the data API. | **The call itself.** Nothing is recorded: no picture, no sound, no transcript. |
| The ordinary safeguarding report, if somebody files one from the call screen. | **Connection details.** The few lines two phones swap to find each other carry network addresses; they live in a short-lived table and are deleted when the call ends. A call both phones abandoned is closed, and its details deleted, by the next call anybody in the database starts: one that rang for a minute counts as missed, one open for four hours as ended. |

The call log is read by the two people in the call, and by the church's
leaders, who hold safeguarding for the church. A call log is metadata, so this
is the same line the app already draws: leaders see that something happened,
never what was said.

## The report route

Every place where people can reach each other needs three things, and a call
is no exception:

1. **A report route on the same screen**: the call screen has a **Report**
   button, written out in words and placed away from the hang-up button, so it
   is never tapped by mistake and never hard to find.
2. **A named person who is told**: a report from a call is the ordinary
   safeguarding report, and it reaches the church's Directors as every other
   report does.
3. **A record that outlives the person**: the call log stays when an account
   is deleted; the person's name on it becomes empty, the row does not go.

## How a call travels

Calls go **directly between the two phones** (WebRTC). The app's server never
sees the picture or the sound.

1. The caller asks the database to start a call. The database checks every
   rule above and writes a log row, or refuses.
2. The person called gets an incoming-call card (and a notification).
3. The two phones exchange one offer and one answer through a short-lived
   table that only those two people can read. These are deleted when the call
   ends.
4. When the phones cannot reach each other directly (some mobile networks
   and office firewalls), the call goes through a **relay** (TURN). The relay
   passes the encrypted media along; it cannot read it. A relay is optional:
   without one, most calls still connect, and those that cannot are told so.

### The relay

The relay password is never in the app. A small server function,
`supabase/functions/call-credentials`, checks that the person asking is in a
call they may be in, then makes a password that lasts a few minutes, in the
standard shared-secret form that coturn and most hosted relays accept. The
shared secret lives only in the function's settings.

## Where the rules live

| Rule | Where |
|---|---|
| Who may call whom, the church switch, minors, busy, rate limits | `supabase/migrations/20261216120000_a_call_stays_inside_the_lines.sql` |
| The proof, written first and run against a database built from nothing | `supabase/tests/a-call-stays-inside-the-lines.sql` |
| Relay passwords | `supabase/functions/call-credentials/index.ts`, with the password itself in `relay.ts` beside it |
| Where a call runs: above the routes, so it survives moving between pages | `components/live/LiveCalls.tsx`, `components/live/CallHost.tsx` |
| The screen and the engine in a real browser | `tests/e2e/a-call-keeps-report-away-from-hang-up.js` |
| Camera permission for the app's own pages only | `next.config.mjs` (`Permissions-Policy: camera=(self)`) |

## If you run a copy

- Deploy the relay function with the command line
  (`npx supabase functions deploy call-credentials`): it is two files, and the
  dashboard's paste box takes one.
- Calls stay off until a leader switches them on, so updating changes nothing
  a member sees.
- To run your own relay, follow [SELF-HOSTED-RELAY.md](SELF-HOSTED-RELAY.md): a
  hardened coturn in `selfhost/relay/`, tested against the real thing.
- To give calls a relay, set `TURN_URLS` (comma-separated `turn:` or `turns:`
  addresses) and `TURN_SHARED_SECRET` on the `call-credentials` function. Leave
  them unset to run without one.
- Before switching calls on for minors, read your own safeguarding policy and
  the guardian consent forms you hold. The app enforces the switch; it cannot
  decide it for you.
