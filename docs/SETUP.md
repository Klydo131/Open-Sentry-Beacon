# Set up your own Hope Beacon

**Four steps. No code to write.**

This is the fast path from a clone to a working church app that real people sign
into from their own phones. The whole backend already ships in this repository —
the schema, the security rules, the sign-in gateway. Nothing here asks you to
build one.

> If you want to understand *how* a backend for this app is designed, or to
> build one on a different stack, read [BUILD-YOUR-OWN.md](BUILD-YOUR-OWN.md).
> That document is a course. This one is the instructions.

The app has a page that does all of this with you and checks your work as you
go. Start the app and open **`/setup`** — it tells you which step you are on
rather than making you guess.

---

## Before you start

You need [Node 22](https://nodejs.org) (22.23.4 or newer) or Node 24, and a free account with a
Postgres host that also provides authentication. The migrations in
`supabase/migrations/` are written for Supabase; [BACKENDS.md](BACKENDS.md)
covers what changes on other hosts.

Total time: about twenty minutes, most of it waiting for a database to start.

---

## Step 1 — Create a database and connect it

Create a new project with your host. When it finishes starting, open its
**Settings → API** page and leave it open — the next command needs two values
from it.

Then, in this folder:

```bash
npm run setup
```

It asks two questions, checks your answers, and writes the settings file for
you. There is no file to create by hand and no variable name to spell.

**It will stop you if you paste the wrong key.** That settings page shows two:
one is meant to be published to every browser, the other bypasses every security
rule in your database. They look alike and sit next to each other. The setup
command reads which one you pasted and refuses the dangerous one.

---

## Step 2 — Create the tables

One command builds the whole database, and it is the same command for every
update later. In your project, open **Connect** and copy the connection string
that starts `postgresql://` (take **Session pooler** if it offers a choice), put
your database password where it says `[YOUR-PASSWORD]`, then run:

```bash
npx supabase db push --db-url "<the connection string>"
```

Answer **Y** when it lists the files. It runs every file in
`supabase/migrations/` in filename order, more than a hundred of them, and
records which ran. Run it again: it should say *"Remote database is up to
date"*. One line it prints is expected: *"Skipping migration
0001a_fix_policy_recursion.sql"*, an early fix that later files rewrote.

Each file builds on the last, so the order is not optional. Running them by
hand in the SQL editor works too, but only in exact filename order, and you
must keep your own record of which ran; [START-HERE.md](START-HERE.md) Part 3,
Step 3 explains that path and what each early file is for.

**Read `0001_core_schema.sql` before you trust it.** Everything protecting your
congregation's privacy starts in that file: a Guide sees their own people and
nobody else's, an Explorer sees only themselves, a Director sees their own
church. It is enforced by the database, not by the screens, which is why it
holds even if somebody calls the API directly.

---

## Step 3 — Restart the app

```bash
npm run dev
```

Settings are read once at startup, so a running app will not notice the file you
just wrote.

The front door changes. Instead of a list of sample people to explore as, you
get a real e-mail and password sign-in — the same screen your church members
will use.

---

## Step 4 — Make yourself the first Executive Director

There is no route to the highest seat from inside the app, on purpose: the app
is invitation-only, which leaves the very first account with nobody to invite
it. So it is granted once, from the database, by whoever owns it:

1. In Supabase, open **Authentication → Users → Add user → Create new user**,
   with your own e-mail address, a strong password, and **Auto Confirm User**
   ticked. The app has no sign-up page.
2. Open `supabase/seed/01_make_me_the_first_director.sql`, change its two
   lines (that same address, and your church's name as members
   will see it), and run the whole file in the SQL editor. It creates the
   church and makes you its approved Executive Director.

Now sign in. You should land on the leader screens. From here everybody else
joins by invitation, which is how it is meant to work: you should never need to
touch the database to add a person again.

Never run `supabase/seed/02_demo_congregation.sql` on a database that will hold
real people. It loads sample people.

---

## Before real people go in

Do not skip this. The rules are the product. [GOING-LIVE.md](GOING-LIVE.md)
is the full list, each step with its proof, and a check that asks every
question at once.

**Try to break in as your least-privileged user.** Sign in as an Explorer and
attempt to reach what they should not: another person's conversation, the church
list, the Director screens. You should be refused every time, by the database
rather than by a missing button.

**Or prove it in SQL**, which is faster and more thorough:

```bash
# run against your database
docs/examples/prove-the-rules.sql
```

**Check `/setup` one last time.** It reports what it can actually see, so a
green result there means the app really is talking to your database — not that
it thinks it should be.

---

## When something is wrong

Open `/setup` first. It names the specific step rather than reporting a general
failure.

| What you see | What it usually means |
|---|---|
| Still showing sample people | The app has not been restarted since step 1, or the settings file was not written |
| "Cannot reach your database" | The address is wrong, the project is paused, or the browser blocked the request |
| "Connected, but the tables are missing" | Step 2 has not been run, or it stopped partway |
| Sign-in says the account is not ready | The account exists but has not been approved: a Director approves it, or, for the very first person, step 4 |

---

## Taking it further

- [EMAIL.md](EMAIL.md) — sending invitations by mail, with any provider (optional)
- [BACKENDS.md](BACKENDS.md) — using a host other than the one these migrations assume
- [SECURITY.md](SECURITY.md) — what the rules guarantee, and what they do not
- [BUILD-YOUR-OWN.md](BUILD-YOUR-OWN.md) — the long course, if you want to build the backend yourself
- [CONTRIBUTING.md](../CONTRIBUTING.md) — how to work on the project itself
