# A church's own tools

Hope Beacon has an empty place in the **Office** for tools that a church adds to
**its own copy**: a form, a calculator, or an assistant the church runs itself.
This project ships the place and nothing in it. Until a church adds something,
nobody sees anything new.

**Who can have one:** Guides, Directors and the Executive Director. An Explorer
never can.

---

## What the app does, and what your church does

| The app | Your church |
|---|---|
| Shows **Our own tools** in the Office when there is one | Writes the tool, in `church-tools/index.tsx` |
| Shows it to Guides and leaders only | Checks that again on its own server, every time |
| Gives the tool the person's role, and nothing about any member | Tells people, in the tool's notice, where their words go |
| Sends what is typed to your own server and shows the answer | Keeps every key on that server, and never in the app |
| Goes on working if the tool breaks | Looks after the tool |

## Adding one

You need your own private copy of the project, connected to your own database
([SETUP.md](SETUP.md)).

1. Copy `examples/church-tools/index.tsx` to `church-tools/index.tsx`.
2. Change its name, what it says about itself, its notice and who it is for.
3. Copy `examples/church-tools/server/index.ts` to
   `supabase/functions/church-tools/index.ts`. Fill in `answer`. Keep the checks
   above it as they are.
4. Set `BEACON_ALLOWED_ORIGINS` on the server to your app's address, and put any
   key the tool needs there too.
   Then deploy it with the sign-in check left on:
   `npx supabase functions deploy church-tools`.
5. Run `npm run build`, open the Office as a Guide, and try it. Then sign in as an
   Explorer and make sure it is not there.
6. Git ignores `church-tools/`, so that it cannot reach this public project by
   accident. In your **private** copy, add it on purpose:
   `git add -f church-tools`. Set `CHURCH_OWN_BUILD=1` when you run
   `npm run verify` there.

To take it out again, delete `church-tools/`, delete the function, and build.

## Rules worth keeping

- **Start with what is typed.** Do not send conversations, prayers, notes, names
  or anything from the database to a tool.
- **A person decides.** A tool can draft. Somebody reads it before it is sent or
  saved.
- **Show an answer as plain writing**, as the example does, never as a web page.
- **If the tool runs on your own computer, put a lock in front of it.** Only your
  own server should be able to reach it, and never anybody on the internet.
- **Never let a tool answer an Explorer**, or stand in for a Guide.
- **Ask whoever looks after privacy in your church first**, and add the tool to
  your privacy notice ([DATA-PROTECTION.md](DATA-PROTECTION.md)).

## What keeps this true

`tests/the-church-tools-place-is-empty.mjs` runs with every change. It fails if a
tool is added to this project, if an Explorer could be given one, or if anything
but the Office opens the place.
