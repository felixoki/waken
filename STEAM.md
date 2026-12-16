# Steam playtest

Goal: friends, then strangers, play Waken through **Steam Playtest**, log in with Steam and join each
other's worlds from the friends list. Free and online only. No paid release, Early Access, Next Fest,
wishlist campaign or local worlds in this plan.

## How to pick this up

- Status: ☐ open · ◐ claimed (date) · ✅ done (commit) · ✖ dropped (reason). IDs are permanent.
- Take the first ☐ whose **Needs** are done, mark it `◐ <date>`, and re-check the code it names: line
  references drift. Edit only your own lines here, other sessions share this file.
- Felix approves designs and anything visible first; after that, build it until it can be tried.
- Record decisions under **Decisions**, with the date. No secrets in this file, only where they are kept.

## Items

| ID | Status | Needs | Item |
|---|---|---|---|
| P1 | ✅ a75048e | | Fullscreen and a resizable window |
| P2 | ✅ b865c1a | | Sessions: the server knows who is calling |
| P3 | ✅ 0e1089e | | One port: worlds reached through the lobby |
| P4 | ✅ 3dbc306 | P2 | Steam login |
| P5 | ✅ dd00781 | P4 | Join friends through Steam |
| P6 | ✅ b548bd3 | P3, waken.gg (Felix) | Domain, TLS, production setup |
| P7 | ✅ 83ea0ea | | Nightly database backups |
| P8 | ✅ 6b98667 | | Replace or clear the unconfirmed sounds |
| P9 | ☐ | Discord link (Felix) | Bug report link, privacy notice |
| P10 | ◐ 2026-12-16 | P4, Felix's registration | Steamworks setup, Windows build, upload |
| P11 | ☐ | P1–P10 | Playtest with friends |

### P1 Fullscreen and a resizable window
`client/src/app/window.ts`, `preload.ts`, `ui/fullscreen.ts`, `ui/Settings.tsx`.
- Resizable window, at least 960×540. Fullscreen through F11 and a checkbox in Settings, remembered in
  `window.json` in userData. Packaged builds start in fullscreen, dev builds in a window.
- Not the HTML fullscreen API: Esc would leave fullscreen, and Esc is the game's menu key.
- Packaged Windows builds have no menu bar.
- The menu title reads the UI scale on every layout, so it grows with the window.
- Checked in the Electron app on macOS. Still to check: a packaged Windows build, including the missing
  menu bar and a real F11 press.

### P2 Sessions
`server/src/session.ts`, `db/members.ts`, `lobby.ts`, `index.ts`; `client/src/ui/lobby.ts`, `Menu.tsx`.
- `POST /session` returns `{ id, token }`. The token is HMAC-signed, holds the player id and expires after
  `SESSION_TTL` (24 h). `SESSION_SECRET` comes from the environment; without it the lobby makes a random
  one at start and passes it to its worlds, so a lobby restart only means logging in again.
- Every `/worlds` route takes the player from the `Authorization` header and answers 401 otherwise.
  `start` and `join` check `world_members`; `join` with an unknown or malformed id is a 404, not a 500.
- Worlds refuse sockets without a valid token or membership (`io.use`), and `PLAYER_CREATE` takes the id
  from the socket. The client sends nothing but the event.
- The client logs in on its first lobby call, keeps the session in memory only, and on a 401 logs in again
  once (`lobby.request`).
- Until P4 the login is the device: the localStorage UUID goes to `/session`, and the player id is
  `device:` plus a hash of it. Ids that other players see can't be used to log in. P4 adds `steam:` ids and
  turns device login off in production.
- Old ids no longer match, so worlds from before don't show up (decision 2026-12-13).
- Checked: `npm test` (session tests in `session.test.ts`), a scripted run against the dev lobby (no token,
  forged token, non-member start and socket, join, rename and leave as a guest, delete), and a new world
  from the Electron menu through to the village.

### P3 One port
`server/src/proxy.ts`, `lobby.ts`, `index.ts`; `client/src/ui/Menu.tsx`, `game/managers/Socket.ts`.
- Each world serves socket.io at `/world/<id>/socket.io` and listens on 127.0.0.1 only.
- The lobby passes WebSocket upgrades on that path through to the world's port (a raw TCP pipe, no
  dependency). An unknown or stopped world gets a 404.
- `/worlds` replies are `{ worldId }`. The client connects to the lobby URL with the world's path.
  `PUBLIC_HOST` is gone.
- The client only uses the websocket transport, so no HTTP polling has to go through the proxy.
- Deploying P2 and P3 breaks clients from before: raise `VERSION` (`globals.ts` and both `package.json`)
  with that deploy, so old clients see "Update required" instead of failing to connect.
- Checked: `proxy.test.ts`, a scripted run against the dev lobby with every socket through 3100 (worlds
  bound to 127.0.0.1), and a new world from the Electron menu through to the village.

### P4 Steam login
`client/src/app/steam.ts`, `preload.ts`, `forge.config.ts`; `server/src/steam.ts`, `lobby.ts`;
`client/src/ui/lobby.ts`, `names.ts`, `Party.tsx`, `Toasts.tsx`.
- `steamworks.js` 0.4.0 runs in the Electron main process only: Steam's app id in packaged builds, 480
  (Spacewar) in dev. If Steam isn't running, it logs "Steam is not available" and the game goes on.
- The renderer asks main for a web API ticket with the identity `STEAM_IDENTITY` and posts it to
  `/session` as `{ steam, device }`. Without a ticket (no Steam, browser) it posts `{ device }` as before.
  A lobby without Steam configured (dev) uses the device, so a running Steam doesn't lock dev out.
- The lobby checks the ticket with `ISteamUserAuth/AuthenticateUserTicket` and takes the name from
  `ISteamUser/GetPlayerSummaries`. The player is `steam:<SteamID64>`; the name travels in the token.
  If the name lookup fails, the player is "Player". Steam down is a 502 with `STEAM_DOWN`.
- Server environment: `STEAM_WEB_API_KEY` (publisher key, `.env` only), `STEAM_APP_ID`, optional
  `STEAM_API` (default `https://partner.steam-api.com`), and `STEAM_LOGIN_ONLY=1` to refuse device logins
  in production.
- Names: the world sends `PLAYER_NAMES` (id → name of everyone in it) on every join. The party list,
  open parties (by leader) and the join and leave toasts show names instead of cut ids. Device players
  are called "Player" plus 4 characters of their hash.
- Packaging: `steamworks.js` is external in `vite.main.config.ts`, and a `packageAfterCopy` hook copies
  it into the app, unpacked from the asar (`.node` and Steam's library can't load from an asar).
- Checked: `steam.test.ts` with Valve's answers faked (valid, rejected, malformed, name lookup down,
  Steam down, not configured). A packaged macOS build loads the module and carries on without Steam.
  In dev, device login, world, and a second player's name in the party data and toasts.
- A real ticket from app 480 (234 bytes) against the dev lobby without a key: logs in as the device.
  The first request right after Steam starts can time out; the next one works.
- Not checked yet: a real ticket against Valve. Needs a Web API key on the server (a publisher key after P10; before that maybe a personal key with
  `STEAM_API=https://api.steampowered.com`, which Valve's docs disagree on).
- `electron-forge package` rebuilds `.vite/build` for production; run `npm run dev:desktop` afterwards,
  or the dev app loads the production client.

### P5 Join friends
`client/src/app/steam.ts`, `preload.ts`, `main.ts`; `client/src/ui/Menu.tsx`, `JoinRequest.tsx`, `App.tsx`.
- Main owns the Steam lobby, so it survives the renderer reload that leaves a world. Once connected, the
  menu calls `steam.enter(world, MAX_PLAYERS)`: main keeps a lobby that already carries the world, or
  leaves the old one and creates a friends-only lobby with `world` set. Everyone in a world can be joined
  from their friends list, not only the host.
- A friend uses **Join Game**. Main stores the lobby id as pending:
  - game running: the `GameLobbyJoinRequested` callback, which also tells the renderer (`steam:request`)
  - game closed: `+connect_lobby <id>` in `process.argv`
- The menu calls `steam.join()` when it mounts and on every request: main joins the pending lobby, reads
  `world` and hands it to the existing `POST /worlds/:id/join`. With nothing pending it leaves the lobby,
  so the menu is never in one.
- In a world, a request opens a pause-menu style dialog ("Join your friend's world? You'll leave this
  one.", Join / Stay). Join reloads, and the menu picks up the pending lobby. Stay or Esc drops it.
- The world id join stays as a fallback.
- Dev only: `desktop.steam.simulate("<lobby id>")` in the renderer runs the same handler as the callback.
- Not built: the in-game invite button. It needs the Steam overlay, and in Electron that forces
  `in-process-gpu` and constant repaints, so measure frame time before turning it on.
- Checked with one Steam account and app 480: a lobby created in one process carries the world id to
  another. The dev app started with `+connect_lobby` joined the friend's world from the menu. In that
  world, a simulated request showed the dialog; Stay kept the world, Join moved to a second friend's
  world. Main menu afterwards stays on the menu. Driven through `--remote-debugging-port`.
- Not checked yet: Steam's own Join Game button and the real callback. Needs a second account (P11).
- No unit tests: the logic is Electron main-process glue around steamworks.js, proven by the run above.

### P6 Domain, TLS, production setup
Covers S4.40, S4.41 and S7.2 in `AUDIT.md`. `scripts/server/docker-compose.yml`, `Caddyfile`; README
"Production server".
- waken.gg at Porkbun (DNS there too): `@` and `play` A records to `178.104.59.213`, TTL 600.
- Caddy 2.6 from Ubuntu's apt serves `play.waken.gg` with Let's Encrypt and proxies to the lobby on 3100,
  WebSockets included. Port 80 redirects to https.
- `/opt/waken/docker-compose.yml` replaces `docker-compose.dev.yml` on the server: Postgres and Redis
  passwords from `/opt/waken/.env` (root:waken 640), refused if missing. Same volumes, so the data stayed.
  The Postgres password was changed with `ALTER USER`; `.env` also holds `DATABASE_URL` and
  `SESSION_SECRET`, so a lobby restart no longer logs everyone out. `waken-clear` and `waken-backup` use the
  new compose file.
- Firewall (ufw): SSH, 80 and 443 only. 3100 and 3001–3200 are closed.
- Version 0.0.2 deployed with P2–P5 from a clean `git archive HEAD`, not the working folder (other sessions'
  uncommitted server edits would have gone out with `server:deploy`).
- `client/.env.production` (git-ignored) and `client:remote` point at `https://play.waken.gg`.
- Checked: a backup before the change, a password login to Postgres over TCP, 3 worlds still there, the lobby
  healthy on 0.0.2, 3100 closed from outside, port 80 redirecting to https.
- Certificate from Let's Encrypt on 2026-12-16, about an hour after the domain was bought (valid to
  2027-03-16, Caddy renews it). Checked through `https://play.waken.gg` with a throwaway player: session,
  new world, socket over wss through the lobby, delete. A 0.0.1 client gets 426 "Update required".

### P7 Backups
`scripts/server/` (`waken-backup`, `waken-backup.cron`, `install-backup.sh`), `scripts/verify-backup.sh`,
`package.json`, README "Backups".
- Postgres runs in Docker from `/opt/waken/docker-compose.dev.yml`; only root can reach Docker, so the
  backup runs as root from `/etc/cron.d/waken-backup` at 04:30.
- `pg_dump -Fc` to `/var/backups/waken/waken-<date>.dump`, checked with `pg_restore -l` before it replaces
  anything, 14 days kept. The folder is `root:waken` with setgid, so the `waken` user can read the dumps.
- Off the server: `npm run server:backup` pulls them into `backups/` (git-ignored) on Felix's Mac. Only as
  fresh as the last pull.
- `npm run verify:backup` restores the newest dump into a scratch `waken_restore` database in the local
  dev Postgres, prints row counts and drops it.
- Checked locally: the dump and check commands on the dev database, a deliberately broken dump refused,
  and a restore whose counts match the source (26 worlds, 26 members, 13 players, 25 world states).
- Installed 2026-12-14. The first production dump (52 KB) pulled with `server:backup` and restored with
  `verify:backup`: 3 worlds, 3 members, 3 players, 3 world states. Not compared against live production
  counts, because the `waken` user can't reach Docker.

### P8 Sounds
`CREDITS.md` marked two packs "Confirm before release": `jute-dh-rpgsounds` (`misc/forge.ogg`) and `steps`
(stone steps and climb). Neither had a licence file, and OpenGameArt couldn't be read automatically to check.
Replaced instead, from authors already credited (decision 2026-12-16):
- `misc/forge.ogg`: JC Sounds "Large Bonfire", 6 s loop. `misc/fire.ogg` (torches, fire bowls, grease) had
  no CREDITS entry either, so it went too: JC Sounds "Torch Flame", 6 s loop.
- `misc/stone_steps.ogg`: three ELVGames stone footsteps going down.
- `misc/climb.ogg`: Kenney creak under three footsteps.
- All level-matched to the files they replace. Previews: `previews/audit/P8/listen.html`.

### P9 Bug reports and privacy
- Link in the menu with the version. Server logs keep enough to find a reported crash.
- Short privacy notice: SteamID, Steam name, saves, server logs, backups, and how to ask for deletion.

### P10 Steamworks
Felix:
- 2026-12-16: registered as an individual, Steam Direct fee paid. Waiting for Valve's review.
- Register with a private email address, finish the identity and tax forms, pay the app fee.
- Ask a tax adviser whether a Gewerbe is needed even though the game is free.
- Create the base app and its Playtest app. Keep both app ids here: base `—`, playtest `—`.
- Capsule images and icons. Content survey: code assistants don't count, AI-made content that players see
  or hear does (dialogue drafts, generated sprites).

Together:
- Windows x64 build, uploaded with SteamPipe. Steam updates it, so no installer or auto-updater.
- Check that the version bump (client and server, `globals.ts` `VERSION`) goes out in step: an old client
  gets "Update required".
- Submit for review, request keys, set the Playtest to Playable and hidden.
- Mac later: it needs signing and notarization.

### P11 Playtest with friends
- A full session on a clean Windows PC: install, login, new world, friend joins, quit, reload, update.
- Tell testers that saves may be wiped. The server runs at most 16 worlds at once, with 8 players each.
- Strangers later: publish the store page and open Playtest signups.

## Decisions

- 2026-12-12 Steam is for playtesting only, no money involved.
- 2026-12-12 Steam login from the start, including joining friends' worlds.
- 2026-12-12 Felix registers with Steamworks once the code items are through.
- 2026-12-13 Old dev and server worlds may go: the new player ids don't match them.
- 2026-12-16 Sounds without a confirmed licence are replaced from credited packs, not traced further.
- 2026-12-16 Steamworks as an individual, no Gewerbe while the game earns nothing. The tax adviser confirms;
  revisit before any paid release.
- 2026-12-16 Domain: waken.gg (Felix buys it). Homepage on the bare domain, the lobby on `play.waken.gg`.

## References

- Playtest: https://partner.steamgames.com/doc/features/playtest
- Login tickets: https://partner.steamgames.com/doc/features/auth
- steamworks.js: https://github.com/ceifa/steamworks.js
- Older findings: `AUDIT.md` section 7. Felix's list: the `DEVLOG.md` backlog.
