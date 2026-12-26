#!/usr/bin/env bash
# Build Hope Beacon's database from nothing, the way a new church does.
#
# ---------------------------------------------------------------------------
# WHY. A church adopting this app creates an empty Supabase project and runs
# every file in supabase/migrations, in order, once. That is the one moment the
# whole history runs from the start, and nobody is watching a test suite when
# it happens. On 23 September 2026 doing exactly this found two ways a fresh
# install stopped halfway (fixed), and a comparison of the result with the live
# database found one protection live had silently lost (restored). This script
# is that proof, kept so it can be run again.
#
# WHAT IT NEEDS: a throwaway database from the same image Supabase runs.
#
#   docker run -d --name hb-fresh -p 5432:5432 -e POSTGRES_PASSWORD=fresh \
#     supabase/postgres:17.6.1.011
#   PGPASSWORD=fresh scripts/fresh-install.sh
#
# It never touches a real project: it refuses to run unless PGHOST is local.
# CI runs it on every push (.github/workflows/fresh-install.yml).
#
# WHAT IT PRINTS at the end is supabase/tests/fingerprint.sql. Run that same
# file against a live project and every line should match.
#
# TWO WAYS IN, BECAUSE A CHURCH HAS TWO. By default every file is run with psql,
# one at a time, in byte order -- the manual path in docs/START-HERE.md. With
#
#   PGPASSWORD=fresh scripts/fresh-install.sh --via-cli
#
# the same files go in through `supabase db push`, the one command the guide
# recommends, which also remembers what it applied so the same command later
# installs only what is new. The CLI reads files differently (it skips any name
# that is not <digits>_name.sql), so CI runs both and requires the two
# fingerprints to be identical.
#
# AND A THIRD WAY, WITHOUT SUPABASE. With
#
#   docker run -d --name hb-plain -p 5434:5432 -e POSTGRES_PASSWORD=fresh postgres:17
#   PGPORT=5434 PGPASSWORD=fresh scripts/fresh-install.sh --plain
#
# the same files go into an ordinary Postgres through the Postgres edition's
# installer (selfhost/server/src/migrate.mjs, docs/POSTGRES.md), and the same
# checks run. CI requires its fingerprint to match the Supabase one on every
# line but `extension`: Supabase ships two extensions (pg_cron,
# pg_stat_statements) that the edition replaces or does not need.
# ---------------------------------------------------------------------------
set -euo pipefail

via="psql"
case "${1:-}" in
  '') ;;
  --via-cli) via="cli" ;;
  --plain) via="plain" ;;
  *) echo "Usage: $0 [--via-cli | --plain]" >&2; exit 2 ;;
esac
# Who may plant invented sign-ins for the checks below: Supabase's superuser,
# or on plain Postgres the ordinary one.
su="supabase_admin"
[ "$via" = "plain" ] && su="postgres"
# Pinned, like everything else CI runs: a new CLI release must not change what
# "the same database" means without somebody choosing to move this.
cli_version="${SUPABASE_CLI_VERSION:-2.117.0}"

export PGHOST="${PGHOST:-127.0.0.1}"
export PGPORT="${PGPORT:-5432}"
: "${PGPASSWORD:?set PGPASSWORD to the throwaway database password}"

case "$PGHOST" in
  127.0.0.1|localhost|::1) ;;
  *) echo "Refusing: PGHOST=$PGHOST is not this machine. This script is for a throwaway database only." >&2; exit 2 ;;
esac

here="$(cd "$(dirname "$0")/.." && pwd)"
log="$(mktemp)"
trap 'rm -f "$log"' EXIT

# The image finishes its own setup before it accepts connections for good.
for _ in $(seq 1 60); do
  psql -U postgres -d postgres -tAc 'select 1' >/dev/null 2>&1 && break
  sleep 2
done

if [ "$via" != "plain" ]; then
  psql -U supabase_admin -d postgres -v ON_ERROR_STOP=1 -q \
    -f "$here/supabase/tests/platform-stand-in.sql" >/dev/null
  # NEW TABLES START CLOSED, as Supabase makes them on every project from 30
  # October 2026 ("Tables not exposed to Data and GraphQL API automatically").
  # Built this way, the install proves the app opens every table it needs BY
  # NAME (20261026180000_every_table_says_who_may_reach_it), so a church that
  # creates its project today gets a working app, not "permission denied".
  psql -U supabase_admin -d postgres -v ON_ERROR_STOP=1 -q <<'SQL'
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role supabase_admin in schema public revoke all on tables from anon, authenticated;
SQL
fi

if [ "$via" = "plain" ]; then
  if ! DATABASE_URL="postgresql://postgres:${PGPASSWORD}@${PGHOST}:${PGPORT}/postgres" \
       node "$here/selfhost/server/src/migrate.mjs" >"$log" 2>&1; then
    echo "The Postgres edition's install stopped:" >&2
    cat "$log" >&2
    exit 1
  fi
  tail -1 "$log"
elif [ "$via" = "cli" ]; then
  # The throwaway database has no TLS, and a password of letters needs no
  # escaping in a URL. Neither is true of a real project, which is why the guide
  # tells a church to paste the connection string Supabase gives them instead.
  if ! (cd "$here" && npx -y "supabase@$cli_version" db push --include-all --yes \
        --db-url "postgresql://postgres:${PGPASSWORD}@${PGHOST}:${PGPORT}/postgres?sslmode=disable") >"$log" 2>&1; then
    echo "supabase db push stopped:" >&2
    grep -iE 'error|failed|skipping' "$log" >&2 || cat "$log" >&2
    exit 1
  fi
  n="$(psql -U postgres -d postgres -tAc 'select count(*) from supabase_migrations.schema_migrations')"
  echo "Applied $n migrations to an empty database with supabase db push."
  # Said out loud rather than buried: a file the CLI will not read is a file a
  # church using the recommended path never gets.
  grep -i 'skipping migration' "$log" || true
else
  n=0
  while IFS= read -r file; do
    n=$((n + 1))
    if ! psql -U postgres -d postgres -v ON_ERROR_STOP=1 -q -f "$file" >"$log" 2>&1; then
      echo "A fresh install stops at migration $n: $(basename "$file")" >&2
      grep -E 'ERROR|DETAIL|HINT|LINE' "$log" >&2 || cat "$log" >&2
      exit 1
    fi
  done < <(find "$here/supabase/migrations" -maxdepth 1 -name '*.sql' | LC_ALL=C sort)

  echo "Applied all $n migrations to an empty database in one pass."
fi

psql -U postgres -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/fresh-install-holds.sql"

# THE CONVERSATION'S RULES, EXERCISED AS PEOPLE rather than read from the
# catalogue: replies stay in their conversation, reactions are the two people's
# alone, a suspended account and a signed-out visitor get nothing. As the
# superuser, because it plants invented sign-ins in auth.users; inside one
# transaction that is rolled back, so the fingerprint below is unaffected.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/a-conversation-can-reply-react-and-speak.sql"

# AN OFFICE PLAN HAS A SIZE, the same way: an approved member keeps plans, one
# account cannot fill the database, as invented people, rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/an-office-plan-has-a-size.sql"

# A LEADER STAYS WITHIN THEIR RANK: nobody appoints above themselves, and
# nobody moves a pairing to read a conversation that is not theirs. Invented
# people, rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/a-leader-stays-within-their-rank.sql"

# A MESSAGE HISTORY OPENS ONLY FOR A REPORT: leadership reads what a withdrawn
# or edited message said only for a reported conversation, and every reading is
# on the record. Invented people, rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/a-message-history-needs-a-report.sql"

# A SECOND STEP ONCE SET UP IS REQUIRED: a password alone does not reach the
# data, the live socket or the files for somebody with an authenticator app,
# and changes nothing for anybody without one. Invented people, rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/a-second-step-is-required.sql"

# WHAT IS DELETED LEAVES NO FILE BEHIND: removing somebody queues every file
# their rows pointed at, and only the service role can read or clear the list.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/what-is-deleted-leaves-no-file-behind.sql"

# A DELETION REACHES EVERYONE: a study a Guide or Director takes back or
# deletes is gone for the Explorer too, and a Guide's own copy is what their
# Explorer is given.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/a-deletion-reaches-everyone.sql"

# LEADERS CHOOSE THE APPS: Admins and Executive Directors add Discover apps;
# everybody in the church reads them; https only and no social feeds.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/leaders-choose-the-apps.sql"

# A CALL STAYS INSIDE THE LINES: off until a leader switches calls on; a
# Guide and their own Explorer call each other; a leader calls a Guide and a
# Guide only asks; minors need consent AND the church's switch; connection
# details are the two people's only and gone when the call ends; the log is
# never rewritten and outlives an account. Invented people, rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/a-call-stays-inside-the-lines.sql"

# ONLINE IS BETWEEN TWO PEOPLE: typing and last online reach the other person in
# an active conversation when both show theirs, and nobody else, a leader
# included; only the latest time is kept; hiding deletes it; anybody not known
# to be an adult is hidden until they choose. Invented people, rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/online-is-between-two-people.sql"

# A POST CARRIES ITS OWN PHOTOS: a writer's photos and clip reach exactly the
# people who may read the post, and nobody adds to somebody else's.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/a-post-carries-its-own-photos.sql"

# A REPORT IS ONE CONVERSATION, AND KEEPS EVERY RULE A REPORT HAD: the person a
# report is about is told nothing until the Director holding it brings them
# in, and then reads all of it; every Admin who may handle it reads it; a
# report filed under the old promise never opens to them; evidence follows the
# report; nobody rewrites one through the data API; a report outlives a deleted
# account. The court room's own proofs went with it (20261027120000); the
# report checks they carried live here. Invented people, rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/a-report-is-one-conversation.sql"

# AN APPOINTMENT IS KEPT LIKE ONE: private to the two people; the other person
# answers it; a change is a new proposal and the old one called off; nobody
# edits or deletes a row directly. Invented people, rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/an-appointment-is-kept-like-one.sql"

# A HUB IS KEPT RUNNING BY GIFTS, where a project switches it on: off as the
# app comes; then every member sees the month's goal and total and how to
# give, never a gift or a giver; only Directors set it up and name treasurers;
# only treasurers record and see each gift. Invented people, rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/a-hub-is-kept-running-by-gifts.sql"

# TRENDS ARE COUNTS ONLY: the trends role reads weekly numbers per church and
# nothing else; a number from 1 to 4 is hidden; nobody signed in to the app
# reads the trends; the role cannot sign in until the owner gives it a
# password. Invented people, rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/trends-are-counts-only.sql"

# A PHOTO IS CHECKED ON THE SERVER: with no address set nothing is asked; with
# one, a photo in a conversation or on a post queues one request, report
# evidence and other files none, and a replaced photo is checked again.
# Rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/a-photo-is-checked-on-the-server.sql"

# WHAT WAS AGREED IS RECORDED: a person records the versions of the Terms of
# Use and Privacy Notice they agreed to, the database dates it, nobody agrees
# for somebody else; a Director names the church and its Data Protection
# Officer, and a signed-out visitor reads exactly those. Invented people,
# rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/what-was-agreed-is-recorded.sql"

# FEEDBACK IS REVIEWED AND HANDED ON: new feedback starts as Received; the
# sender reads its status and never the review; a Director of the same church
# writes the review and moves the status; nobody else reads either; what was
# sent cannot be rewritten. Invented people, rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/feedback-is-reviewed-and-handed-on.sql"

# A WAITING MEMBER IS NAMED: when an invited member who needs approval signs
# up, the church's Directors and Executive Directors are told their name, from
# the sign-up, the invitation or "A new member", never "Somebody". Invented
# people, rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/a-waiting-member-is-named.sql"

# THE SECURITY RECORD CANNOT BE REWRITTEN: each line chained to the one before
# by its hash, never edited or deleted, a change behind the guards found at its
# own place, and the tripwire recording whoever calls it. Rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/the-security-record-cannot-be-rewritten.sql"

# AN INVITATION CAN BE DECLINED: only by the invited person, only while it is
# open; whoever sent it is told and the account it made is removed. Rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/an-invitation-can-be-declined.sql"

# A RESOURCE IS SHARED AND WATCHED: it reaches only the person it was sent to,
# both ways; the record sees an add, a share and a changed address; a Director
# can stop it, and a sender can take it back. Rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/a-resource-is-shared-and-watched.sql"

# ACTIVITY REACHES THE OTHER PERSON: a pairing, a message, a share, a study,
# a lesson read, a meeting, a post, a notice and the Guides' room each tell the
# right person, never with the words. Rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/activity-reaches-the-other-person.sql"

# A GUIDE SIGNS THEIR COMMITMENTS with their own name; leaders of their church
# see who has; nobody writes, changes or deletes a signature directly. Rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/a-guide-signs-their-commitments.sql"

# AN APPOINTMENT KEEPS ITS RECORD: either person says an agreed, past one took
# place or did not, once, recorded with their name; the other is told once.
# Rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/an-appointment-keeps-its-record.sql"

# THE PLAN SETS THE ALLOWANCE: the free plan by default; one row says the
# church pays and each person's room grows; only leaders see how full the
# church is, as totals. Rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/the-plan-sets-the-allowance.sql"

# AN ENDED PAIRING IS READ-ONLY: no message, edit, reaction, photo, appointment
# or study goes into it; both can still read it. A file row names its own
# author's file; a leader removes a post's files in their own church only; one
# person has a day's worth of room. Rolled back.
psql -U "$su" -d postgres -v ON_ERROR_STOP=1 -q \
  -f "$here/supabase/tests/an-ended-pairing-is-read-only.sql"

echo
echo "Fingerprint (compare with the same file run against a live project):"
psql -U postgres -d postgres -tA -F ' ' -f "$here/supabase/tests/fingerprint.sql"
