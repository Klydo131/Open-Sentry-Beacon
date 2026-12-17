# Running your own call relay

**For whoever looks after your church's servers.** Calls in Hope Beacon go
straight from one phone to the other. When two phones cannot reach each other
(one on mobile data and one behind an office firewall, say), the call goes
through a **relay** instead. This guide sets up a relay you run yourself, on a
small server of your own, so that no outside company sees your members'
network addresses. Allow an hour or two.

[VIDEO-CALLS.md](VIDEO-CALLS.md) explains who may call whom and what is kept.
This guide only covers the relay. The files are in `selfhost/relay/`.

## What a relay can and cannot see

| It can see | It cannot see |
|---|---|
| The network addresses of the two phones in a call, and of the relay itself | What anybody says or shows. The relay passes along packets that the two phones have encrypted between themselves (this is how WebRTC works; it is not something this guide tests) |
| When a call starts and stops, and roughly how much data it carries | Who the people are. The password a phone presents carries a random word, never a name or an account |

Running it yourself means that information stays with you. The relay's console
log holds members' network addresses when something goes wrong; docker keeps
at most three small files of it (15 MB), and `docker compose down` throws them
away. Say in your Privacy Notice that calls may pass through a relay your
church runs.

## What you need

- **A small Linux server** with a public IPv4 address. A relay does little
  work; what it uses is bandwidth. Choose a plan with a fixed monthly allowance
  and a bandwidth alert, so a surprise cannot become a bill. As a rough guess
  (not measured), a call that has to use the relay carries about 1 GB an hour.
  Many calls connect directly and never touch it.
- **A name for it**, such as `relay.example.org`, pointing at the server's
  address (an A record). The name is for the security certificate.
- **Docker with the compose plugin** on the server.

## 1. Open these ports, and only these

| Port | For | Open to |
|---|---|---|
| 22/tcp | Signing in to the server | Only your own address, if you can |
| 80/tcp | Getting the certificate | Anyone, and only until step 3 is done and again every 60 days or so |
| 3478/udp and 3478/tcp | Calls | Anyone |
| 5349/tcp | Calls over TLS (for networks that block the rest) | Anyone |
| 49152-49999/udp | The calls themselves | Anyone |

With `ufw`:

```bash
sudo ufw allow 22/tcp
sudo ufw allow 3478
sudo ufw allow 5349/tcp
sudo ufw allow 49152:49999/udp
sudo ufw allow 80/tcp        # remove it after step 3: sudo ufw delete allow 80/tcp
sudo ufw enable
```

The relay uses the server's own network (docker's "host" mode), so these
firewall rules are what decide what is reachable. Not tested on a real server:
the checks here ran with the firewall off.

Also keep the server's clock right (`timedatectl` should say it is
synchronised): a password carries an expiry, and a clock hours out of true makes
good passwords look expired.

## 2. Get the files

On the server, from your copy of the repository:

```bash
git clone --depth 1 <the address of your copy of the repository>
cd <the repository>/selfhost/relay
cp .env.example .env
chmod 600 .env
```

## 3. Get a certificate

```bash
sudo certbot certonly --standalone -d relay.example.org
```

The relay runs as an unprivileged user (number 65534) and cannot read
certbot's own folder, so give it a copy it can read, and have certbot refresh
that copy at every renewal:

```bash
sudo mkdir -p /etc/hope-beacon-relay/certs
sudo tee /etc/letsencrypt/renewal-hooks/deploy/hope-beacon-relay.sh >/dev/null <<'EOF'
#!/bin/sh
set -eu
src=/etc/letsencrypt/live/relay.example.org
dst=/etc/hope-beacon-relay/certs
install -o 65534 -g 65534 -m 600 "$src/fullchain.pem" "$dst/fullchain.pem"
install -o 65534 -g 65534 -m 600 "$src/privkey.pem" "$dst/privkey.pem"
cd /path/to/the-repository/selfhost/relay && docker compose restart
EOF
sudo chmod 755 /etc/letsencrypt/renewal-hooks/deploy/hope-beacon-relay.sh
sudo /etc/letsencrypt/renewal-hooks/deploy/hope-beacon-relay.sh   # once, now
```

Change `relay.example.org` and the path to your own. Running the script now
only places the certificate files; if it complains that nothing is running to
restart, that is expected, because the relay starts in step 5. At each renewal
the restart drops any call going on at that moment, about every two months.

Tested: the relay starts and answers TLS with a certificate that only user
65534 can read. Not tested: certbot itself.

## 4. Fill in `.env`

Open `.env` and set:

- `RELAY_PUBLIC_IP`: the server's public address. If the provider gives the
  server a private address with a public one forwarded to it, write
  `PUBLIC/PRIVATE`, for example `203.0.113.10/10.0.0.4`.
- `TURN_SHARED_SECRET`: made on the server with `openssl rand -hex 32`. Keep a
  copy in your password manager. **It is the key to the relay: never put it in
  a chat, a ticket, an email or the repository.** `.env` is ignored by git on
  purpose.
- `CERT_DIR`: `/etc/hope-beacon-relay/certs`.

Leave `TURN_SHARED_SECRET_NEXT` empty.

## 5. Start it, and check it

```bash
docker compose up -d
docker compose logs --no-color | tail -5       # ends with "Relay ports initialization done"
```

Then ask the relay to do what a call asks of it. This uses the secret already
inside the container, so you type none:

```bash
docker compose exec -T relay sh -c \
  'turnutils_uclient -W "$TURN_SHARED_SECRET" -p 3478 -n 2 -m 2 -y <RELAY_PUBLIC_IP> >/dev/null 2>&1; echo "exit: $?"'
```

`exit: 0` means a password was accepted and a call leg carried data. `exit: 255`
means it was not: the usual causes are a wrong `RELAY_PUBLIC_IP`, the firewall,
or a secret that was changed after the relay started (restart it). Run it again
with a wrong secret (`-W "not-the-secret"`) and it must say 255; a relay that
accepts anything is worse than none.

Check TLS from anywhere:

```bash
echo | openssl s_client -connect relay.example.org:5349 -servername relay.example.org 2>&1 | grep "Verify return"
```

It should say `Verify return code: 0 (ok)`.

## 6. Tell the app

In the Supabase dashboard, for **each** project that runs your church's app, open
**Edge Functions**, then **Secrets**, and add three:

| Name | Value |
|---|---|
| `TURN_URLS` | `turn:relay.example.org:3478?transport=udp,turn:relay.example.org:3478?transport=tcp,turns:relay.example.org:5349?transport=tcp` |
| `TURN_SHARED_SECRET` | The same secret as in `.env` |
| `STUN_URLS` | `stun:relay.example.org:3478` |

Type the secret in the dashboard yourself. The function hands out passwords
that last four hours and keeps nothing; it ignores any address that does not
start `turn:` or `turns:` (and `stun:` or `stuns:` for `STUN_URLS`). Secrets are
read when the function starts; if a change does not take effect within a minute
or two, redeploy the function (`call-credentials`). Not tested against a live
project yet.

Two projects can share one relay and one secret. If you would rather each had its
own, put one project's secret in `TURN_SHARED_SECRET` and the other's in
`TURN_SHARED_SECRET_NEXT`: the relay accepts both.

## 7. Try a real call

Calls stay **off** until a Director switches them on (Admin, Church, Calls). Then
call between a phone on mobile data and a computer on your church's Wi-Fi. If it
connects with picture and sound, the relay or a direct route is working. A
computer using Chrome can show which: open `chrome://webrtc-internals` before
the call and look for the route type `relay`. Nobody has made a call on your
servers yet; this is the first real test.

## Keeping it safe

- **Switch on the server's automatic security updates**, and sign in with a key,
  not a password.
- **Update the relay on purpose.** The image is pinned by digest. To update, read
  the new version's release notes, put its address in `.env` as `RELAY_IMAGE`,
  run `docker compose up -d`, repeat the step 5 checks, and ask the project to
  change the default.
- **Watch the bandwidth.** Set the provider's alert. `turnserver.conf` also caps
  each password to 6 simultaneous connections, each connection to 1.5 Mbps, and the
  whole server to 100 Mbps (tune them to your plan). These caps are set, not load-tested.
- **The relay cannot be used to reach your server's own network.** Its
  configuration refuses to forward to private, loopback and link-local addresses
  (the last includes a cloud server's metadata address). Never remove those
  lines and never add `allowed-peer-ip`. `selfhost/relay/test/the-relay-holds.mjs`
  checks the refusals against a real relay.

## Changing the secret

Do it if it may have leaked, and on a schedule if you like. It locks nobody out,
but restarting the relay drops calls in progress, so choose a quiet hour.

1. Make a new secret (`openssl rand -hex 32`). In `.env` put it in
   `TURN_SHARED_SECRET_NEXT`. Run `docker compose up -d --force-recreate`. The
   relay now accepts passwords made with either secret.
2. In the Supabase dashboard, set `TURN_SHARED_SECRET` to the new secret.
3. Wait at least four hours, so every password made with the old secret has
   expired.
4. In `.env` move the new secret into `TURN_SHARED_SECRET` and empty
   `TURN_SHARED_SECRET_NEXT`. Run `docker compose up -d --force-recreate`.

## If it is being abused

Stop it with `docker compose stop`. Calls that can connect directly still work;
those that needed the relay will say they could not connect. Change the secret
before starting it again.

## What is tested, and what is not

Tested by `selfhost/relay/test/the-relay-holds.mjs` (run by `.github/workflows/relay.yml`
whenever the relay, the function or the call engine changes), against the real
configuration and a real coturn:

- the relay starts from the real compose file, and its secret never appears in its logs;
- a password made by `call-credentials` is accepted; one made with another secret,
  and an expired one, are refused;
- the relay refuses to forward to `10.x`, `169.254.169.254`, `127.0.0.1`,
  `192.168.x`, `172.16-31.x` and `100.64.x`, and does forward to a public address
  (so the refusals are real, not a test that never tried);
- changing the secret works as described above;
- two browsers connect through the relay and nothing else, and picture flows.

Not tested: a real server and firewall, certbot, TLS at renewal, a real call
between two members' phones, many calls at once, the caps, IPv6, and the
Supabase side (the secrets and the function against a live project).
