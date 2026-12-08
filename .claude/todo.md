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

## Phase 4 — go live
- [x] Live at https://bank.8bitcode.net (2026-12-08): stack on :8003, tunnel + DNS, runner auto-deploys on push to `main`, nightly backups at 03:30
- [ ] User: sign up with the owner invite link (expires 2026-12-15), set the PIN, invite spouse
- [ ] Android APK: `npx eas-cli build -p android --profile preview` in `app/` (needs an Expo account login)
- [x] Cloud build (2026-12-08): GitHub builds, the Pi only packages an 18 MB release (deploy ~2 min, disk use flat)
- [x] Installable web app (2026-12-08): manifest, coin icon (web + Android `app.json`), page template `app/public/index.html`
- [ ] Bump `actions/upload-artifact@v4` → v7 and `download-artifact@v4` → v8 (Node 20 deprecation warning; works today). Read their breaking changes first.
- [ ] **Move the Pi to boot from a USB SSD** (94% used, 1.8 GB free on the 29 GB SD card). The user has a 512 GB ex-Windows SSD:
  - User first: copy off any old Windows files; put it in a USB 3 (UASP) enclosure if it's an internal drive; plug it into the free **blue** USB 3 port
  - Claude, when it's connected: look only (size, SMART health, contents, speed). Format nothing until the user confirms
  - Then, with approval: copy the SD card to the SSD, set USB boot, pick a reboot window, check every service, tunnel and runner. Keep the SD card as a fallback
  - Checked 2026-12-08: Pi 4 Model B, bootloader from Nov 2025 (supports USB boot; a newer one is available but not needed), no undervoltage or throttling
- [ ] Check `chores-chart`'s deploy workflow also runs `docker image prune -f`
- [ ] Backups are on the Pi's own SD card: copy `~/digital-bank/backups` somewhere else (the NAS data drive?) so a dead card doesn't take them too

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
- The web page `<head>` comes from `app/public/index.html` (Expo's template with `%WEB_TITLE%`); everything in `app/public/` is copied into the export as-is
- Expo Router keeps the previous screen mounted on web: Playwright locators need `.filter({ visible: true })`
- In the esbuild bundle `require.main === module` is true for every file, so CLI entry points must be separate files (`migrate-cli.ts`)
- Tests: the API login limiter allows 10 logins per 15 minutes per IP, so repeated e2e runs can hit 429
