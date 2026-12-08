# Digital Bank

A pretend bank for kids' real savings. Grown-ups record money coming in (allowance, gifts, chores) and going out (what it was spent on); each kid gets a bright balance card, a weekly in/out chart and a history. No real money moves: it's a shared notebook for the family.

- **Web + Android** from one Expo (React Native) app
- **API:** Node + Express + Drizzle, JWT logins, bcrypt-hashed passwords and PIN
- **Database:** Postgres
- **Hosting:** Docker Compose on the Raspberry Pi behind the Cloudflare tunnel, at `bank.8bitcode.net`

## How it works

| Who | Can do |
|---|---|
| Kids | Look at the Home tab: balances, chart, recent activity |
| Grown-ups (with the 4-digit family PIN) | Add money, spend, add/edit/remove kids, set spending limits, invite another grown-up, change the PIN or a password |

- **Family PIN:** shared by every grown-up in the family. Unlocking puts the app in "parent mode" until it goes to the background or someone taps **Lock**. Five wrong tries lock it for 5 minutes.
- **Spending limit:** the most a kid can spend in one go. A kid's own limit wins over the family-wide one; empty means no limit. Deposits are never limited.
- **Invites:** Settings → Grown-ups → *Make an invite code*. Codes work once and expire after 7 days. The second grown-up signs up with *I have a code*.
- **Removing a kid** hides them and their history (the rows stay in the database).
- **Removing a grown-up** logs them out everywhere; transactions they recorded stay.

## Layout

```
api/              Express API (routes -> services -> Drizzle), migrations in src/db/migrations
app/              Expo Router app (app/ = screens, components/, hooks/, lib/, store/)
packages/shared/  zod schemas, response types and money helpers used by both
Dockerfile        api and web images; compose.yml runs db + api + web (nginx)
scripts/          backup-db.sh for the Pi
tools/            project-map PDF generator (docs/project-map.pdf)
```

## Local development

Needs Node 22 and a Postgres to point at (the shared dev DB on the Pi, or `docker compose -f compose.dev.yml up -d`).

```bash
npm install
# api/.env: DATABASE_URL=postgres://...  JWT_SECRET=<anything long>
npm run dev -w api        # http://localhost:3000, applies migrations on start
npm run web -w app        # http://localhost:19006
```

Other commands:

```bash
npm run typecheck -w api
npx tsc --noEmit -p app
npx drizzle-kit generate --name <what_changed>   # in api/, after editing schema.ts
npm run db:migrate -w api                        # apply migrations without starting the server
npx prettier --write "api/src/**/*.ts" "app/**/*.{ts,tsx}" "packages/shared/src/**/*.ts"
```

`tsx watch` restarts on code changes but does not notice a new migration `.sql` file: restart the API after generating one.

## Deploying to the Pi

Follows the same pattern as the other apps on the Pi: one Compose stack, one host port (**8003**), a Cloudflare tunnel ingress rule, and a self-hosted GitHub Actions runner that rebuilds on every push to `main`.

One-time setup on the Pi (`ssh pi@<pi-ip>`):

1. `git clone https://github.com/Melz8bit/digital-bank.git ~/digital-bank && cd ~/digital-bank`
2. `cp .env.production.example .env.production`, fill in `POSTGRES_PASSWORD` and `JWT_SECRET` (`openssl rand -hex 32` for each), `chmod 600 .env.production`
3. `docker compose --env-file .env.production up --build -d`, then `curl localhost:8003/api/health` → `{"status":"ok"}`
4. Tunnel: add to `/etc/cloudflared/config.yml`, **above** the final `http_status:404` rule:
   ```yaml
   - hostname: bank.8bitcode.net
     service: http://localhost:8003
   ```
   then `cloudflared tunnel route dns homepi bank.8bitcode.net` and `sudo systemctl restart cloudflared`
5. Runner: GitHub → repo Settings → Actions → Runners → *New self-hosted runner* (Linux, ARM64). Install it in `~/actions-runner-digital-bank` (its own folder, not another app's), then `sudo ./svc.sh install pi && sudo ./svc.sh start`.
6. Backups: `chmod +x scripts/backup-db.sh` and add the crontab line from the top of that script.

After that, every push to `main` redeploys. If `.env.production` changes, run `docker compose --env-file .env.production up -d` (not `restart`, which doesn't re-read the env file).

### Android

`app/eas.json` builds point at `https://bank.8bitcode.net/api`. From `app/`: `npx eas-cli build -p android --profile preview` gives an installable APK (needs an Expo account).
