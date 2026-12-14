# Martian 101 — Your First Sol

Watch the original one-minute Project Mars film, orbit the site in **Explore**, or choose **Play First Sol** at any point. Take the first shift as a systems engineer at a 100-person settlement in Arcadia Planitia in 2070. The film remains silent. The game synthesizes local suit and vehicle sounds. The scene is procedural and runs without a backend, account, remote assets or API keys.

## Start

Use Node.js 22.12+ or 24 and a browser with WebGL 2 and hardware acceleration. From this folder run the following commands.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [localhost:5173](http://localhost:5173/). The server listens on localhost only. Press Ctrl+C in its terminal to stop it. On macOS or Linux use `npm` in place of `npm.cmd`. Run `npm.cmd run build` to produce the static `dist` directory and `npm.cmd run preview` to serve that build locally.

## Play First Sol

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

Local storage holds one checkpoint, preferences and a personal best for this browser and origin. New game replaces this checkpoint. No progress is uploaded. The report can download a local PNG or copy your result. On localhost the shared link points to the GitHub project. When hosted it points to the current app URL.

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

## Railway

Use the repository root, the `main` branch and Railpack with Node.js 24. Keep development dependencies available at build time. Vite needs them to produce `dist/`.

| Setting | Value |
| --- | --- |
| Clean install for local reproduction | `npm ci --include=dev` |
| Build command | `npm run build` |
| Start command | `npm start` |
| Healthcheck path | `/healthz` |

`server.mjs` serves the compiled index and assets using Node built-ins. It binds to `0.0.0.0` on Railway's injected `PORT` and defaults to 8080 locally. No API keys are required. Ensure the public domain's target port matches the listening port. Remove stale service overrides that run Vite in dev or preview mode.

After merging a release PR, verify [GitHub autodeploys](https://docs.railway.com/deployments/github-autodeploys) or use **Deploy Latest Commit**. [Redeploy](https://docs.railway.com/deployments/deployment-actions) on an older deployment reuses its code and settings. Check that `/healthz` returns HTTP 200 and compare its `commit` with the deployed GitHub revision. The value is null when Railway's Git SHA is absent. Verify **Play First Sol** loads the habitat.

## Static hosting

For a Vercel project use the Vite preset, the repository root, `npm run build` and output directory `dist`. No environment variables or server functions are needed. WebGL 2 is required for the interactive modes.
