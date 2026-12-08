# Digital Bank — Todo

Day-to-day progress. The detailed history of each step is in `.claude/session-logs/` and git; this file tracks what's left.

## Done
- [x] Phase 0: scaffolding (npm workspaces `app` / `api` / `packages/shared`)
- [x] Phase 1: auth + PIN (signup/login, JWT, family PIN with lockout, PIN-gated Settings, auto re-lock)
- [x] Phase 2: deposits/withdrawals + dashboard (Steps 1–10; 2026-12-08 finished Steps 8–10: money form, chart, styling)
- [x] Phase 3: settings + multi-child + invites (2026-12-08): edit/remove kids, avatars, colors, per-kid and family spending limits, family name, invite codes + invite signup, co-parent list/remove, change PIN, change password, Lock, Log out
- [x] Phase 4 (code side, 2026-12-08): `Dockerfile`, `compose.yml` (db + api + nginx on :8003), `nginx.conf`, `.github/workflows/deploy.yml`, `scripts/backup-db.sh`, `app/eas.json`, README with the Pi checklist
- [x] Backlog cleared 2026-12-08: removed unused `GET /children/:childId/transactions`; capitalized categories; custom zod messages; Prettier pass; `"lib": ["ES2020"]`; deleted-parent token → `SESSION_INVALID`; Logout button; browser-tested auto-logout; `?limit=` / "Show more"; PIN relock bug (attempts never hit 5 again after a lock expired)

- [x] Invite-only signup (2026-12-08): grown-up invite links + owner-only new-family links, `/join` replaces `/signup`
- [ ] Add `ADMIN_EMAILS=<your login email>` to `api/.env` and restart the API, so the "New families" section shows up in dev

## Phase 4 — go live (needs the Pi; see README "Deploying to the Pi")
- [ ] Build the images once for real. Not tested yet: Docker Desktop wasn't running on Windows. The web export and the API bundle were each verified on their own.
- [ ] Pi: clone to `~/digital-bank`, write `.env.production` (`POSTGRES_PASSWORD`, `JWT_SECRET`), `docker compose --env-file .env.production up --build -d`, check `curl localhost:8003/api/health`
- [ ] Cloudflare tunnel ingress for `bank.8bitcode.net` → `http://localhost:8003`, `cloudflared tunnel route dns homepi bank.8bitcode.net`, restart `cloudflared`
- [ ] Self-hosted runner in `~/actions-runner-digital-bank` (registration token from GitHub → Settings → Actions → Runners; user has to fetch it)
- [ ] Backup cron line from `scripts/backup-db.sh`
- [ ] Android APK: `npx eas-cli build -p android --profile preview` in `app/` (needs an Expo account login)

## Phase 5 — stretch ideas (none started)
- [ ] Savings goals per kid ("Bike: $45 of $120") with a progress bar on the card
- [ ] Recurring allowance (e.g. every Saturday) instead of adding it by hand
- [ ] Undo / delete a mistaken transaction (today the fix is an opposite transaction)
- [ ] Un-archive a removed kid from Settings (the data is kept; `archived_at` just needs clearing)
- [ ] Kid-only view (a device that can never enter parent mode)

## Maintenance
- [ ] `docs/project-map.pdf` is out of date since 2026-11-04 (no `logout.ts`, `family.routes.ts`, nor the ~20 files added 2026-12-08). The generator needs a box per file on an 8-column grid that is already full, so it needs a new layout. Decide: rebuild it or retire it.
- [ ] Build Ledger artifact (https://claude.ai/artifact/XsCEU2QLwnw5h8QYb5FFkZ) stopped at the tutor-mode features; same decision as the PDF
- [ ] ESLint with `@typescript-eslint/no-floating-promises` (missing `await` bit us 3× and `tsc` caught none)
- [ ] `npm audit`: ~20 vulns, mostly inside Expo's tree. Revisit on the next Expo SDK bump; don't `--force`
- [ ] Linux machine has system npm **9.2.0**, which strips `libc` fields from `package-lock.json`. Upgrade npm there, or `git checkout -- package-lock.json` after installs
- [ ] Login rate limit (10 per 15 min per IP) is in memory: it resets when the API restarts. Fine for one process on the Pi.
- [ ] `~/.claude`: never `git add -A` there without checking `.gitignore` first (`.credentials.json` and `history.jsonl` sit in the same folder)

## Gotchas worth keeping
- New migration `.sql` files are not picked up by `tsx watch`: restart the API to apply them
- After a dependency change, restart Expo with `--clear` if the web bundle breaks
- Route files live under `app/app/`, not `app/`
- Expo Router keeps the previous screen mounted on web: Playwright locators need `.filter({ visible: true })`
- In the esbuild bundle `require.main === module` is true for every file, so CLI entry points must be separate files (`migrate-cli.ts`)
- Tests: the API login limiter allows 10 logins per 15 minutes per IP, so repeated e2e runs can hit 429
