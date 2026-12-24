# Security

This guide is for anyone who runs their own Hope Beacon: a church's IT
volunteer, a developer, or somebody building with AI tools. It covers how to
report a problem, who is responsible for what, and how to secure your own copy,
with samples you can adapt.

**[SECURITY-FOR-LEADERS.md](SECURITY-FOR-LEADERS.md) is one page for the people
who answer for a church**, and members have `/safety` in the app.

**[SECURITY-LAYERS.md](SECURITY-LAYERS.md) puts all of this in order**: eight
layers, from the packages the app is built from to the people who run it, each
with what it stops, where it lives, the check that proves it, how to keep it
current, and the questions to answer when you add something new. Start there
if you maintain a copy.

---

## Reporting a vulnerability

**Do not open a public issue.** Use GitHub's private vulnerability reporting: on this repository's page, open the **Security** tab and choose **Report a vulnerability**.
A report there is visible only to maintainers until a fix is published.

Include what an attacker can do, stated as an outcome ("any visitor can read
X"), the smallest steps that reproduce it, and the commit you tested. You will
get an acknowledgement within **7 days**. There is no bounty programme.

Please do not publish exploit code, proofs of concept or scans of anybody's
deployment, and do not test against a church's live site. Test against your own
copy.

---

## Who is responsible for what

Hope Beacon is free software, provided **as is**, without warranty (the MIT
License). Responsibility follows control:

| Who | Responsible for |
|---|---|
| **The church or developer who deploys a copy** (the operator) | Everything about that deployment: the database and its rules, keys and secrets, hosting and its settings, who is given access, backups, updates, and the personal data of its members. The operator is the controller of that data under the law that applies to it, for example the Philippine Data Privacy Act (RA 10173) or the GDPR. |
| **Contributors** | That a change they submit passes the checks (`npm run verify`) and contains no secret and no real person's details. |
| **Whoever runs an AI tool** | What that tool does with the access it is given. |
| **The maintainers of this repository** | The code in `main` and its checks, and fixing vulnerabilities reported in that code. Not any deployment, its data or its settings. |

If you run a copy, read the rest of this guide before you invite real people.

---

## What this app is, in security terms

**As shipped, there is nothing to breach.** No backend, no accounts, no network
calls, no analytics. Every screen runs from a store in the browser, and the
sample church is fiction. That is why you can hand it to anybody to try.

Three tests hold that promise:

| Check | What it refuses |
|---|---|
| `tests/no-backend.js` | A database dependency, an API route that stores data, any analytics or error-reporting SDK, any call to an external server. |
| `tests/no-secrets.js` | A credential of recognisable shape in any tracked file, a filled-in secret slot or a real `.env`, a key file, saved login or database dump, anything secret exposed under a browser-visible prefix, an e-mail address at a domain that could reach a real inbox or a phone number anywhere, a photo that says where it was taken. |
| `tests/security-invariants.mjs` | Weakened security headers, a URL guard that stops blocking `javascript:`, CI that could be hijacked by a pull request. |

Run them with `npm test`.

---

## Securing your own Hope Beacon

The day you connect a real database, **you own the security of what you
connected.** The practices below apply to any backend. The samples use Supabase
(PostgreSQL) and Next.js, because the app does; rename the tables and columns to
match your own.

### 1. Put authorisation in the database

The screens decide what to *show*. They cannot decide what somebody is
*allowed to have*, because anybody can send a request without using your
screens at all. Put the rule next to the data, where every route into it must
pass.

```sql
-- A table only its author can read or change.
alter table public.notes enable row level security;

create policy "authors read their own notes"
  on public.notes for select to authenticated
  using (author_id = auth.uid());

create policy "authors add their own notes"
  on public.notes for insert to authenticated
  with check (author_id = auth.uid());
```

- Turn on row-level security for **every** table. A table with it on and no
  policy is closed to the browser, which is the safe default.
- Test with two real accounts: sign in as one and try to read the other's
  rows. A rule is not finished until you have watched it refuse.
- Decide what leaders can see. Hope Beacon shows leaders counts, not
  conversations; if you connect a backend, that boundary is yours to keep in
  your rules.

### 2. Nobody raises their own privileges

A person may edit their name and photo. They must never be able to change their
own role, approval or church, whatever the screen sends.

```sql
create or replace function public.keep_privileges_unchanged()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated')
     and (new.role is distinct from old.role
          or new.approved is distinct from old.approved
          or new.church_id is distinct from old.church_id) then
    raise exception 'only an administrator can change this'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger keep_privileges_unchanged
  before update on public.profiles
  for each row execute function public.keep_privileges_unchanged();
```

On the app's side, send a fixed list of fields when somebody saves their
profile, never the whole object.

**Suggested, not required: a seat above your administrators.** Hope Beacon has
one role above Director (`executive` in the database). Only that seat can
appoint, suspend or remove a Director, and it reviews what Directors do in the
security audit. This separates duties: an administrator who goes wrong can be
stopped by somebody they cannot remove. The setup script gives the seat to the
first account, because something has to appoint the first Director. Whether
anybody else holds it is your church's decision; churches that use it usually
give it to their most senior leaders.

The seat does not need to be advertised. Screens and documents that members
read call it "church leader", and your privacy notice should still say that
church leaders can see how the app is used, so that everything members are told
stays true.

### 3. Functions that run with more rights

A `security definer` function runs as its owner, so it can read past the
caller's rules. Write each one to answer only about the caller, and close the
two common holes: an unpinned `search_path`, and the default grant to everyone.

```sql
create or replace function public.my_church_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select church_id from public.profiles where id = auth.uid()
$$;

revoke execute on function public.my_church_id() from public, anon;
grant execute on function public.my_church_id() to authenticated;
```

Write every table name in full (`public.profiles`), so a pinned, empty
`search_path` cannot be pointed elsewhere.

### 4. Keep secrets on the server

Anything the browser can read, every visitor can read. In Next.js, any variable
whose name starts with `NEXT_PUBLIC_` is sent to the browser.

```bash
# .env.local: never committed (.gitignore already excludes it)

# Safe in the browser: the project address and the public (anon) key.
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Server only. Never give these a NEXT_PUBLIC_ prefix.
EMAIL_API_KEY=keep-this-in-your-host-or-supabase-secrets
```

- The public key is safe only because your database rules (sections 1 to 3)
  decide what it can reach.
- The service role key skips every rule. Supabase gives it to your server
  functions on its own; never copy it into a browser file, a component, an
  `.env` the browser can read, or a commit. The same goes for any other
  server key, such as your email provider's.
- Turn on GitHub secret scanning and push protection. If a key is ever
  exposed, rotate it at once; deleting the commit is not enough.

### 5. Compare secrets in constant time

When a server function checks a key, an ordinary `===` stops at the first
different character, and the time it takes can hint at how much was right.
Compare digests instead, so every wrong key takes the same time.

```ts
// Deno or any runtime with Web Crypto.
async function sameKey(a: string, b: string): Promise<boolean> {
  const hash = (s: string) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  const [x, y] = (await Promise.all([hash(a), hash(b)])).map((d) => new Uint8Array(d));
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

const bearer = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
if (!SERVICE_KEY || !(await sameKey(bearer, SERVICE_KEY))) {
  return new Response('Forbidden', { status: 403 });
}
```

### 6. Check and limit on the server

Anything enforced in the browser can be skipped by opening the network tab.
Validate input where it lands, and limit anything that sends mail, writes rows
or costs money.

```sql
-- The database refuses what the screen should never have sent.
alter table public.posts
  add constraint posts_title_length check (char_length(title) between 1 and 200);
```

```sql
-- A simple per-person limit: at most max_hits of one action per window.
create schema if not exists private;
create table if not exists private.request_log (
  caller uuid not null,
  action text not null,
  at timestamptz not null default now()
);
create index if not exists request_log_recent on private.request_log (caller, action, at);
revoke all on schema private from public, anon, authenticated;

create or replace function public.allow_request(what text, max_hits int, per interval)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare recent int;
begin
  select count(*) into recent from private.request_log
   where caller = auth.uid() and action = what and at > now() - per;
  if recent >= max_hits then
    return false;
  end if;
  insert into private.request_log (caller, action) values (auth.uid(), what);
  return true;
end;
$$;

revoke execute on function public.allow_request(text, int, interval) from public, anon;
grant execute on function public.allow_request(text, int, interval) to authenticated;
```

A server function then asks `allow_request('invite', 5, interval '1 minute')`
before it does the work. Key a limit on something the caller cannot change for
free (their account, not a header they send), and clear old rows on a schedule.

### 7. Show people's words as text, never as code

React escapes text by default; keep it that way.

- Do not use `dangerouslySetInnerHTML` for anything a person typed. If you must
  show HTML, clean it first with a maintained sanitiser such as DOMPurify.
- Allow only safe link types. A `javascript:` link runs code when tapped.

```ts
export function safeHref(raw: string): string | null {
  try {
    const url = new URL(raw);
    return ['https:', 'mailto:', 'tel:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}
```

### 8. Send security headers

Headers tell the browser what your pages may load and who may frame them. In
Next.js they go in `next.config.js`:

```js
const supabase = 'https://<ref>.supabase.co';

const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=(self)' },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      `connect-src 'self' ${supabase} ${supabase.replace('https', 'wss')}`,
      `img-src 'self' data: blob: ${supabase}`,
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; '),
  },
];

module.exports = {
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }];
  },
};
```

- Next.js needs its start-up scripts allowed by `script-src`. A policy with a
  per-request nonce is the strongest; the Next.js documentation on Content
  Security Policy shows how. Test any change in a real browser.
- Check what your host actually sends: `curl -I https://your-site`.

### 9. Files people upload

Keep uploads in a **private** bucket, open them through signed addresses that
expire, and give each folder an owner.

```sql
create policy "people upload into their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'private-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "people open their own files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'private-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
```

- Set a size limit and a list of allowed file types on the bucket. Refuse SVG,
  which can carry script.
- Cap what one account can store. Hope Beacon allows each file up to 10 MB, and
  each person up to 300 files or 200 MB in their Resources and handouts; that
  bounds what one stolen password can cost the church.
- Remove the location a phone camera writes into a photo before it is sent.
- A suspended account should neither upload nor open anything.

### 10. Sign-in and sessions

- **Invitation only.** Turn off public sign-up, and create accounts from a
  server function that checks the inviter's role.
- **Temporary passwords expire.** Hope Beacon's invitation password works for
  three days; after that the database replaces it and signs out every device
  that used it.
- **Sign out everywhere.** Choosing a new password signs out every other
  device, and the Password page has **Sign out everywhere else**.
- **An ended session is refused at once.** Check on the server, on every
  request, that the session is still on record, so a signed-out phone cannot
  keep reading.
- **Two-step sign-in for leaders.** Anybody can add an authenticator app in
  Settings, Password, **Two-step sign-in**; recommend it to everybody who can
  see the member list, and make the database require the second step once it
  is set up.

**A lost phone with two-step sign-in.** Confirm who is asking first, in person
or on a phone number you already have: removing the second step is exactly what
somebody who stole the password would ask for. Then, in the SQL editor:

```sql
delete from auth.mfa_factors
where user_id = (select id from auth.users where email = 'their address');
```

They sign in with their password and can set it up again.

### 11. Your repository, CI and dependencies

- **Updates.** Turn on Dependabot alerts and security updates, and check in a
  configuration so update pull requests arrive on their own:

  ```yaml
  # .github/dependabot.yml
  version: 2
  updates:
    - package-ecosystem: npm
      directory: /
      schedule:
        interval: weekly
    - package-ecosystem: github-actions
      directory: /
      schedule:
        interval: weekly
  ```

  Run `npm audit --omit=dev` before a release, and read what an update changes
  before you merge it.
- **Workflows.** Give each workflow the least it needs, pin every action to a
  full commit, and never run a pull request's code with your secrets
  (`pull_request_target` with a checkout of that code does exactly that).

  ```yaml
  permissions:
    contents: read

  jobs:
    verify:
      runs-on: ubuntu-latest
      steps:
        - uses: actions/checkout@<full-40-character-commit> # v4
        - run: npm ci && npm run verify
  ```

- **Secrets in CI.** Keep a secret that can read your database in a GitHub
  environment limited to `main`, with yourself as a required reviewer, not as
  a repository secret every branch can read.
- **Review.** Protect `main` and require review from code owners for database
  rules, workflows and server routes.

- **A supply-chain attack is a new version, not an old one.** The worms of
  2025 and 2026 (Shai-Hulud, CHAINDROP) spread through freshly published
  releases of well-known packages, some carrying valid provenance. Before
  taking an update, check who published it and when (`npm view <pkg>@<version>
  time maintainers`), prefer a release that has been out a few days, and
  install with `--ignore-scripts` while you look at what changed in
  `package-lock.json`. An update that adds packages you did not ask for is a
  question to answer before you commit it.

### October 2026: what was patched, and what was not

In the week of 14 to 21 October 2026 Node.js, Next.js, React and PHP all
shipped emergency security releases. Hope Beacon was brought up to date on 26
October 2026; `tests/the-october-2026-patches-hold.mjs` keeps it there.

| Component | Was | Now | Why |
|---|---|---|---|
| Next.js | 15.5.28 | 15.5.28 (already) | Remote code execution in the image optimiser (SVG via sharp), Server Actions denial of service |
| sharp | 0.35.5 | 0.35.5 (already) | The SVG flaw Next.js's fix relies on |
| React, React DOM | 19.0.0 | 19.0.9 | Server-components fixes of 14 October and the earlier 2026 denial-of-service fixes |
| DOMPurify | 3.4.16 | 3.4.17 | Sanitiser bypasses (critical) |
| fast-uri, postcss-selector-parser, vite | older | 3.1.9, 6.1.5, 7.3.7 | Build-time and development fixes |
| nodemailer (Postgres edition) | 10.0.13 | 10.1.7 | Address parsing could send to a recipient the header did not name |
| Node.js in the edition's images | 22.x before 21 October | 22.23.4 | Brotli decoder overflow (remote code execution) and nine more |
| Node.js in CI | the runner's cached 22.x | newest 22.x (`check-latest`) | The same |
| Table access on Supabase | opened by Supabase's default | opened by name; TRUNCATE, TRIGGER, REFERENCES, MAINTAIN taken from signed-in people | Supabase creates tables closed from 30 October 2026; see below |

**Not affected:** PHP's "PHP2Shell" flaws of 21 October (the app itself has no
PHP; the example programs in `examples/` do, and run on whatever PHP a church
installs, which is why they now say which release to run; see November below),
and the keyv, cacheable, @subql/common and tensorlake package
compromises (none is in this project's dependency tree).

**Known and accepted, until the Study Room's editor is updated:**
`@blocksuite/*` 0.22.4 depends on zod 3.25.76. Its advisory (memory exhaustion
while validating very large collections, fixed only in zod 4.6.6) is about the
reader's own browser, inside the editor. `npm audit` counts every editor package
above it, so one cause is reported as many findings. The only fix is an older
editor (0.20.0) without features the Study Room uses, so it is recorded in
`security/accepted-advisories.json` with a review date. Revisit when
`@blocksuite/affine` publishes a release on zod 4.

**No longer accepted, since 24 December 2026:** KaTeX and minimatch, which the
editor also pinned to older versions, are now forced to patched ones (0.18.10 and
11.0.22) through `overrides` in `package.json`.
`tests/the-november-2026-patches-hold.mjs` keeps them there.

**Tables closed by default.** From 30 October 2026 Supabase stops opening new
tables to the data API. Every table Hope Beacon's signed-in people reach is now
granted by name in `20261026180000_every_table_says_who_may_reach_it.sql`, the
default for a new table is closed on every project, and the fresh install
builds with Supabase's new default so CI proves a new church's install works.
A migration that adds a table must grant it to `authenticated` by name, or
revoke it; `tests/every-table-says-who-may-reach-it.mjs` fails otherwise.

**For the founder of each project** (settings no code can change):

- In Supabase, Authentication, set the email code and link lifetime to one
  hour or less (the security advisor's `auth_otp_long_expiry`).
- Vercel runs the app on its managed Node 24; its October patch (24.22.1) is
  Vercel's to apply. A new deployment after 21 October picks up what Vercel
  has rolled out.

### November 2026: an audit against a checklist, and what it changed

On 8 November 2026 the app was audited with the method in
`.claude/skills/audit/SKILL.md` (pstack's Investigation playbook, kept in
`tools/pstack/`): correct, safe, holds under load, tested, fast, lean. It also
measured the app against OWASP's Top 10 (2021), the checklist most security
reviews use. Where each stood, in one line:

| OWASP risk | Where it stands | Proved by |
|---|---|---|
| Broken access control | Row-level security on every table; each table opened or closed by name; nobody can raise their own role | `tests/every-table-says-who-may-reach-it.mjs`, `tests/nobody-promotes-themselves.mjs` |
| Cryptographic failures | HTTPS with two years of HSTS; backups encrypted; no secrets in the repository | `tests/no-secrets.js` |
| Injection | No raw HTML from people's words; a sanitiser for rich text; the database reached through parameterised calls | `tests/security-invariants.mjs` |
| Insecure design | Eight layers, each with a check | `tests/the-security-layers-hold.mjs` |
| Security misconfiguration | Strict headers, no plugins, forms send only to the app; one known looseness, `'unsafe-inline'` for scripts, below | `tests/the-protections-hold.mjs` |
| Vulnerable components | An audit gate with dated exceptions; Dependabot; every Action pinned to a commit | `scripts/audit-gate.mjs` |
| Identification and authentication | Two-step sign-in; a session ended at once; temporary passwords that run out; no list of accounts to find | `tests/an-ended-session-ends-at-once.mjs` |
| Software and data integrity | A lockfile; pinned Actions; the offline helper served by the app itself; backups behind an approval | `tests/the-security-layers-hold.mjs` |
| Logging and monitoring | A security audit table and the feedback inbox; no alerting on unusual activity, which is usual at one church's size | Layer 7 of [SECURITY-LAYERS.md](SECURITY-LAYERS.md) |
| Server-side request forgery | The one server fetch refuses private addresses and checks every redirect | `tests/the-protections-hold.mjs` |

**A known looseness, and why it stays for now.** The script rule has to allow
`'unsafe-inline'` because Next.js writes small startup scripts into each page.
The stricter way, a fresh random value on every request, makes every page
rendered per request and stops it being cached, which costs the phones this
app is for. What stands in for it: no raw HTML from people's words, a
sanitiser for rich text, no third-party scripts, and `form-action 'self'`.
Revisit it when Next.js can allow its startup scripts by hash.

**Page weight is now guarded, because a heavy page is a risk on weak signal.**
`tests/the-door-is-light.mjs` holds the four pages somebody sees before signing
in to 340 kB of JavaScript, and every page behind sign-in to 430 kB, so neither
grows unnoticed.

**Known and accepted: `minimatch`.** A pattern built to amplify can make it
slow. The only path to it is the Study Room editor's own schema matching, and
the fix exists only in a major version the editor does not take yet. It is in
`security/accepted-advisories.json` with a date to review it.

**What an audit of this size cannot do, so should not be mistaken for it.**
Every database function was not read one by one, and nobody outside the
project has tried to break in. A church holding records about minors should
have an independent penetration test before a second church joins and once a
year after, by somebody with no part in building it.

**What was added after it, the same week:**

- **Trusted Types, reported and not yet enforced**, with one strict policy
  (`lib/trusted-types.ts`). The browser logs every string written into the
  page as HTML or used as a script address that the policy would refuse. It
  refuses nothing yet.
  - **Why:** enforced, it would stop opening a music score and pasting into
    the Study Room, which each need a named policy of their own first.
  - **How that was found:** every walk was run once with it enforced, and the
    music room's walk could not open its score. The paste was found by
    searching the shipped code, since the walks paste only pictures (which
    passed).
- **The supply chain held by a check** (`tests/the-supply-chain-holds.mjs`):
  every package from the public registry with a SHA-512 hash, only four named
  packages allowed to run code at install, Dependabot waiting a week before
  offering a new version, OpenSSF Scorecard and CodeQL every week, and a
  bill of materials kept with every audit run.
- **Every unused browser feature switched off**, and other sites kept from
  loading this one's files (`Cross-Origin-Resource-Policy`).
- **A security record chained by its hashes**, which cannot be edited or
  deleted and shows where it was changed if it ever is, with a **Check the
  record** button and a seal for the church's leaders.

**One habit the audit added.** Before each release, compare the files in
`supabase/migrations` with the database's own list of applied migrations
(Supabase's migration list, or `select version from
supabase_migrations.schema_migrations`). An update that is in the code and not
in the database is not a hole, because the app is built to cope, but a
protection or a record the update was written for is not happening until it is
applied.

### November 2026: the second round of releases

Between 3 and 19 November 2026 Next.js, Node.js, Caddy, PHP and Java all
published security fixes, and the news was full of attacks on Java and PHP
applications. On 19 November every part of this project was checked against
them; `tests/the-november-2026-patches-hold.mjs` keeps it there.

| Component | Where | Was | Now | Why |
|---|---|---|---|---|
| Next.js | the app | 15.5.29 | 15.5.29 (already) | Seven fixes of 3 November: cache leaks between users, a cookie exposed on Edge routes, an SVG check bypassed |
| React | the app | 19.0.9 | 19.0.9 (already) | The critical server-components flaw of 14 October (GHSA-xqc2-xf4c-x3h3) |
| Node.js | the Postgres edition's images | 22.23.4 | 22.23.5 | Eleven fixes of 11 November in HTTP/2 and TLS, four of them high |
| Caddy | the Postgres edition's web server | 2.11.7 | 2.11.9 | FastCGI and JOSE fixes of 4 and 5 November |
| Jackson | `examples/java` | 2.18.2 | 2.22.4 | Thirteen advisories, five high |
| Starlette, FastAPI | `examples/server-python` | 0.46 under FastAPI 0.115.12 | 1.10.0 under FastAPI 0.162.5 | Seven advisories, three high |
| tokio-postgres | `examples/server-rust` | 0.7 | 0.7.18 or later | A malformed reply could crash the server |
| PHP | `examples/php`, `server-php`, `server-laravel` | "8.1+" | 8.2+ on its newest release | 8.1 receives no fixes; a critical release was announced for 19 November |

On 23 December 2026 two more were updated: es-toolkit to 1.54.0
(GHSA-mc5p-3gj7-h877, options that could be compiled as code; it draws the
drawing board's diagrams) and postcss-selector-parser to 6.1.6
(GHSA-67xj-gfww-g738, used only while building). The October check holds both.

**Is the app exposed to the Java and PHP attacks?** No. The app is
TypeScript on Node.js, served by Vercel or by the Postgres edition's Node
server, with a Postgres database behind it. No Java or PHP runs anywhere in it,
and the new check fails if any is added outside `examples/`. The example
programs are small clients and servers a church may copy, and they are only as
safe as the language that runs them; `examples/README.md` now says which
releases to run.

**What `npm audit` still reports, and why it is accepted.** The same three
advisories in the Study Room's editor as before: zod, KaTeX
and minimatch, each in `security/accepted-advisories.json` with a review date.
The zod entry's reason was wrong and is corrected: it said the editor checks
only the reader's own document, but a shared study room carries other members'
content too. The worst a member of the same church could do with it is make
another member's browser tab run out of memory. It reads and changes nothing.

**How updates keep arriving without anybody remembering.**

- Dependabot offers new versions every week. Security fixes come at once;
  other versions wait a week, so a hijacked release has time to be caught.
- The audit gate runs every Monday and on every change to a lockfile. It
  fails on any new advisory of moderate severity or worse.
- CI always installs the newest Node 22.
- Vercel patches the Node it runs the app on.

What none of this does is update the programs in `examples/` or a church's own
server. Those are each church's to keep current.

### 12. Working with AI tools

- Give an AI tool a development database, never your live one's keys.
- Set its connection to your database and hosting to **ask every time** before
  it runs SQL, applies a migration or deploys.
- Treat what the tool reads (issues, web pages, files, comments) as data, not
  instructions. `AGENTS.md` section 0.3 says why.
- Read every change before you merge it, and never let a tool switch off or
  loosen a check to make it pass.
- In this repository, `.claude/agents/security-reviewer.md` and the `/audit`
  skill review a change for security before it is merged.

### 13. Settings that live outside the code

Some protections are switches in Supabase and GitHub, which no file in this
repository can turn on. Check them once when you set up, and again after
anybody new is given access.

| Where | Set it to | Why |
|---|---|---|
| Supabase → Authentication → "Allow new users to sign up" | **Off** | The app is invitation-only, and invitations are made through the service role, so nothing breaks. Left on, the public key alone can create accounts. |
| Supabase → Authentication → email code expiry | **Under an hour** | A sign-in code that lasts longer is longer to steal. |
| Supabase → Authentication → "Prevent use of leaked passwords" | **On** (Pro plan) | Refuses any password already in the Have I Been Pwned list, which is the list an attacker tries first. The app's own rules (`lib/password-rules.ts`) cannot know it. |
| Supabase → Authentication → minimum password length | **8** | The same as the app (`PASSWORD_MIN` in `lib/password-rules.ts`), so the service and the screens agree. A service set higher than the app refuses members with a message the app cannot explain. |
| Supabase → Authentication → Multi-Factor → authenticator app (TOTP) | **Enabled** (the default) | Two-step sign-in in the app uses it. Switched off, nobody can set it up. |
| GitHub → Settings → Environments → `backup` | Allow `main` only, you as **required reviewer**, `SUPABASE_DB_URL` and `BACKUP_PASSPHRASE` as its secrets | The database address can read everything. As a repository secret, any workflow on any branch can read it, so anybody who can push, or an AI tool working with that access, could copy it out. `.github/workflows/backup.yml` explains. |
| GitHub → Settings → Code security | **Private vulnerability reporting, secret scanning and push protection on** | The "report a vulnerability" link above depends on the first; the others stop a key from being pushed by mistake. |
| GitHub → Settings → Branches (or Rules) for `main` | **Require review from Code Owners** | Then a pull request that touches the files in `.github/CODEOWNERS` (database rules, workflows, server routes, the AI brief) waits for your review. |
| Any AI tool's connection to your database or hosting | **Ask every time** for running SQL, applying migrations and deploying | The prompt is what stands between an AI session and your live data. `AGENTS.md` section 0.3 says why an AI tool must not act on instructions it merely read. |

### 14. Before you invite real people

Run these on your own project, signed in to its SQL editor.

```sql
-- Every public table has row-level security on. Expect no rows.
select tablename from pg_tables
where schemaname = 'public' and not rowsecurity;

-- Every security definer function pins its search_path. Expect no rows.
select p.proname
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prosecdef
  and not exists (
    select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%'
  );
```

- [ ] Public sign-up is off, and two test accounts cannot read each other's data.
- [ ] No secret appears in the browser: search the built site for your service
      role key's first characters.
- [ ] `curl -I` on your site shows the security headers.
- [ ] Backups run, and you have restored one to a scratch project at least once.
- [ ] Leaders have two-step sign-in on.
- [ ] Your privacy notice at `/privacy` names your church as the controller,
      with a contact and how long data is kept.
- [ ] Dependabot alerts are on, and somebody is named to read them.

---

## Making Hope Beacon safer together

Improvements to the code's security are welcome as pull requests: a stricter
rule, a new check, a clearer sample in this guide.

- A **vulnerability** goes through a private advisory (above), never a public
  issue or pull request that describes it before a fix is out.
- Every pull request runs `npm run verify`. A change to database rules,
  workflows or server routes waits for a code owner's review.
- A new protection should come with a check that fails when the protection is
  removed. Break it on purpose once, and watch it fail, before you trust it.

---

## Search engines

**Your deployment is invisible to search by default, and a church should leave
it that way.** A church Beacon holds real people's names and conversations, and
a shared deep link that gets indexed is the cheapest possible leak — nobody has
to break anything, they only have to search.

Three signals say so together: a `<meta name="robots">` tag on every page,
`/robots.txt`, and the `X-Robots-Tag` response header. All three read one
variable, so they cannot end up disagreeing with each other:

```
BEACON_PUBLIC_SITE=1   # opt IN to being findable. Unset, the default, means no.
```

Set it only on a deployment with no real people in it — a public demo or a
showcase, where being unfindable is the bug. Do not set it on a church's Beacon.

What this is not: `robots` directives are a request. The large search engines
honour them and anything that does not care ignores them. They keep your app out
of Google; they are not access control. If a page must not be read by a
stranger, it needs a sign-in, not a header.

---

## Sample data

The sample church is fiction and must stay fiction. Names use reserved domains
(`.example`, `.test`) that can never resolve to a real inbox, and a test enforces
it. **Never commit real people's details**, not even briefly, not even in a
branch — a public repository is indexed within minutes and git remembers.

---

## Supported versions

`main` is the only supported version. Fixes land there; there are no backports.
