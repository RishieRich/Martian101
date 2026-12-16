# Martian 101 — Your First Sol

Watch the original one-minute Project Mars film, orbit the site in **Explore**, or choose **Play First Sol** at any point. Take the first shift as a systems engineer at a 100-person settlement in Arcadia Planitia in 2070. The film and orbit view are open to everyone. Register to play First Sol. If crew records are offline, you can play a temporary run without saving. The film remains silent. The game synthesizes local suit and vehicle sounds.

## Start

Use Node.js 22.12+ or 24 and a browser with WebGL 2 and hardware acceleration. From this folder run the following commands.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [localhost:5173](http://localhost:5173/). The server listens on localhost only. Press Ctrl+C in its terminal to stop it. On macOS or Linux use `npm` in place of `npm.cmd`. Run `npm.cmd run build` to produce the static `dist` directory and `npm.cmd run preview` to serve that build locally.

## Play First Sol

Enter your email and name and choose a country or **Prefer not to say**. You can opt in to being remembered on this browser for 30 days. The default cookie lasts for the browser session. Use **Forget registration & leave** on a shared device. This disconnects the registration and leaves the local game save in place.

Pause or open your mission report for **Feedback & LinkedIn**. Returning to the cinematic also offers an optional rating and comment until you submit a response for that session. You can skip it. Closing the tab itself bypasses this prompt.

Start in the commons. Look for the orange diamond and approach the air monitor on your left. Walk around the central planter to check your suit. Cycle the marked airlock, then head to Kestrel on the striped bay. Follow the paired poles out to the weather mast. Brake and exit to inspect it. Bring the rover back along the same route. Continue on foot to the ice works, oxygen plant, crop gallery and emergency power cabinet.

| Action | Desktop | Touch |
| --- | --- | --- |
| Move, drive, reverse, steer | WASD or arrow keys | Left stick, down to reverse |
| Look around | Click the view for mouse lock, drag if unavailable, Q/R to turn | Drag the view with a second finger |
| Run | Hold Shift | Push the stick to its edge |
| Inspect, cycle a door, board or exit | E or click the action | Tap the action above the controls |
| Jump or brake | Space | Jump or Brake |
| Switch chase and cab | C | Cam |
| Map or journal | M or Tab | Map or book icon |
| Pause and release mouse | Escape | Pause icon |

The map has separate station and ridge scales. The journal tracks objectives, power, reserves and bonuses. Pause for sensitivity, sound, camera sway, recovery, a new game or the film. When mouse lock is unavailable, drag or use Q/R. After Escape, select Resume or click the view again to recapture the mouse.

Six missions award 1,100 XP. Discover ten sites for 150 more. Complete the shift without a failed command or rescue and keep suit oxygen, suit power and rover charge at or above 20% for 100 XP. The top rank is Mars Pioneer at 1,350. In free roam, visit optional sites and reopen the report from the journal. Choose Winter Watch when starting another game for alternate faults and a solar blackout.

The suit replenishes in the commons and farm. Stop in the rover bay to charge Kestrel. **Recover at habitat** returns you and the rover to safety while preserving objectives. Using recovery during a mission forfeits the safe shift bonus. Recovery in free exploration preserves all earned XP.

Local storage holds one checkpoint, preferences and a personal best for this browser and origin. New game replaces this checkpoint. The server receives active time, missions reached, XP and optional feedback. It cannot restore a saved world. The report can download a local PNG or copy your result. On localhost the shared link points to the GitHub project. When hosted it points to the current app URL.

## Watch and record

- Space toggles playback. R restarts. Left and right skip five seconds. Drag the timeline or use Chapters to jump to a sequence.
- F toggles fullscreen. H hides all controls, titles and cursor. Press H or tap to restore. For recording, open [the paused first frame](http://localhost:5173/?t=0), enter fullscreen, hide the controls and press R. The last frame holds.
- Explore opens the completed base. Drag to orbit and scroll or pinch to zoom. Select a system for a camera position and short annotation. Habitat, Farm and Utilities expose interiors. Cinematic resumes the saved playhead.
- Mission brief pauses the film for the daily balance and linked evidence. [Engineering notes](SCIENCE.md) describe assumptions, limitations and resupply needs.

## Deterministic capture

Use a 1920 × 1080 viewport at device scale 1. Rendering is capped at about 2.07 million pixels. The timeline is time-based, so a slow computer may skip frames during live playback. Tabs pause while hidden. A seeded world and absolute-time animations support repeatable seeking within one browser and GPU configuration.

```js
window.mars.clean(true)
window.mars.frame(0)     // paused, frame numbers use 30 fps
window.mars.frame(1799)  // last frame before 60 seconds
window.mars.seek(25.5)   // seconds, clamped to [0, 60]
window.mars.play()
window.mars.pause()
```

For offline capture, wait for `window.mars` and `document.fonts.ready`, then take a browser screenshot after each call to `frame(n)` for 0 through 1799. A second canvas composits chapter dissolves, so capture the whole viewport.

## Preview and verification

[First Sol gameplay screenshots, test results and performance](GAMEPLAY.md)

[![Kestrel leaving the rover bay](previews/first-sol/sol-drive.jpg)](GAMEPLAY.md)

[Survey](previews/mars-2.jpg) · [Robotic buildout](previews/mars-12.jpg) · [Life support](previews/mars-23.jpg) · [Crops](previews/mars-34.jpg) · [Commons](previews/mars-43.jpg) · [Aerial](previews/mars-57.jpg)

With Chrome installed, run `npm.cmd run lint`, `npm.cmd run build` and `npm.cmd test`. The tests start a temporary production server and check the rules, HTTP responses, every built asset, film controls, First Sol and the WebGL fallback. Captures go to the ignored `checks/` folder. Set `UPDATE_PREVIEWS=1` only when intentionally refreshing the six tracked 1080p film frames. The aerial frame also supplies the mission card and WebGL fallback.

For the full 60-second playback run `node playback.mjs` against the local dev server or set `MARS_URL` to a running build URL with a trailing slash. Set `BROWSER_CHANNEL` to `msedge` for Edge.

## Project map

- `main.js` controls the renderer, camera paths, light, clock and orbit mode.
- `terrain.js` creates multiscale terrain, rock fields, atmosphere and dust.
- `forms.js`, `settlement.js`, `machines.js` and `interiors.js` build the scene and animate components.
- `index.html`, `style.css` and `ui.js` supply the player, site guide and resource estimates.
- `layout.js` and `game/` provide shared site coordinates and the playable campaign. See [game architecture and checks](GAMEPLAY.md) and [science and simulation limits](SCIENCE.md).

The six shots use dissolves, time-lapse assembly, sectional views and flow bands to explain the design. The game adds a simplified resource model. Neither mode predicts mission safety.

## Deploy on Railway + Neon

Use the repository root, the `main` branch and Railpack with Node.js 24. Keep development dependencies available at build time. Vite needs them to produce `dist/`.

| Setting | Value |
| --- | --- |
| Clean install for local reproduction | `npm ci --include=dev` |
| Build command | `npm run build` |
| Start command | `npm start` |
| Healthcheck path and timeout | `/healthz` with a 60-second timeout |

`server.mjs` serves the compiled pages and crew API. It binds to `0.0.0.0` on Railway's injected `PORT` and defaults to 8080 locally. Ensure the public domain's target port matches the listening port. Remove stale service overrides that run Vite in dev or preview mode.

Create a Neon Free project in AWS US East 1 (N. Virginia). In **Connect**, enable pooling. Set only these three variables on the Railway web service. Keep secrets out of Git, logs and client bundles.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon pooled connection string with `sslmode=require`. The role must be able to create tables and indexes. |
| `CREW_ADMIN_KEY` | Generate a random key locally with at least 32 characters. Keep a private copy for signing in to `/admin`. |
| `NODE_ENV` | Set to `production`. |

Leave `DIGEST_TO`, `DIGEST_FROM` and `RESEND_API_KEY` intentionally unset. The disabled digest makes no network requests or database queries. The maintenance job still checks for expired data once a day while running and on database initialization.

After merging, check that Railway deployed the latest `main` commit. Verify these paths over HTTPS.

- `/healthz` returns HTTP 200 and the deployed commit (or null if absent). This liveness check never contacts Neon.
- `/readyz` checks PostgreSQL and returns HTTP 200 with `crew` set to `postgres`, or HTTP 503 when unavailable. Check manually to avoid repeatedly waking idle compute.
- Register a test player, play First Sol and submit feedback. Check the session in `/admin` and delete the test registration.

### When free limits run out

[Railway Free](https://docs.railway.com/pricing/free-plan) stops the app until the next cycle when its usage credit runs out. When [Neon Free](https://neon.com/pricing) exhausts its compute allowance, it refuses connections until the allowance resets. If the app is still running, a registration outage offers **Play without saving**. The temporary run sends no progress or feedback and leaves the browser checkpoint unchanged.

## Crew data

Open `/admin` over HTTPS and enter the private key. The dashboard shows session rows, aggregate counts, feedback filters and CSV export of the current 50-row page. Lock the page when finished. The key lives in the open page's memory. Keep exports private and handle deletion requests separately for saved CSVs and backups.

The app counts page loads, including refreshes, by India calendar day. It stores no IP address in the database. A play starts when the simulation first advances. Sessions keep the highest mission count and XP reached, even for a resumed save. Player counts group unverified, lowercased email addresses. Treat them as estimates. Active time updates periodically and on pause or exit, so abrupt closure and offline play can lose the final update.

The app creates `mars_crew`, `mars_plays` and `mars_daily` automatically. The retention period is 180 days. Cleanup removes expired registrations and their sessions. Player information is never used for marketing. For verified deletion requests, use **Delete player by email** in `/admin`. Confirm the address carefully. All matching registrations, plays and feedback are removed together. Anonymous daily totals remain separate.

Vite dev and preview use disposable in-memory PostgreSQL for local testing. `npm start` without a database does the same only outside production and Railway. Use synthetic records locally. Production never falls back to an in-memory database.
