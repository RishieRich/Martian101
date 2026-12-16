# Your First Sol

Start with [controls and setup](README.md#play-first-sol). Read [the engineering notes](SCIENCE.md) for the distinction between Mars observations, conceptual settlement sizing and game rules.

[Commons](previews/first-sol/sol-intro.jpg) · [Rover](previews/first-sol/sol-drive.jpg) · [Touch cockpit](previews/first-sol/sol-touch-rover.jpg) · [Emergency dispatch](previews/first-sol/sol-dispatch.jpg) · [Shift report](previews/first-sol/sol-report.jpg)

## Runtime

- `main.js` owns one renderer, scene, camera and animation loop. Entering the game saves the camera and playback state, pauses the film and disables orbit input. Leaving restores the original materials, fog, camera, render sizing and previous mode. Film recording still uses the seeded scene and absolute timeline.
- `layout.js` defines shared coordinates in metres from the commons, with east along +X and north along −Z. `game/world.js` builds the interactive layer on first entry, indexes terrain triangles in 10 m cells and reuses the settlement's commons, farm and exterior views. The game caps the render buffer at 1.44 million pixels or 760,000 with a coarse pointer.
- `game/navigation.js` supplies the map, objective marker and interactions from one site registry. It resolves walking, sliding, driving, boarding, dismounts and door transfers against simplified footprints. `game/rover.js` constructs Kestrel and animates suspension attitude, wheels and dust. The cab and chase cameras use the same vehicle pose.
- `game/game.js` runs the active shift in steps of at most 1/60 s and caps elapsed time at 125 ms per frame. Menus suspend the simulation. Blur, page hiding and lost pointer lock clear held inputs. `game/input.js` handles keyboard, touch, locked mouse and drag look, plus optional local audio.
- `game/sol.js` owns the 14 objective transitions, six rewards, two sets of equipment faults, resource balance, ranks and versioned local storage. XP derives from progress and unique sites. Safe shift eligibility stops changing at completion. Free exploration can still earn the survey bonus. Checkpoints save every five active seconds and on important actions. Invalid data falls back to a fresh game or a safe location.
- `game/hud.js`, `game/panels.js` and `game/game.css` draw prompts, instruments, maps and decisions. `game/report.js` uses the completed shift and a local film still to make a 1200 × 1200 PNG. Native sharing and copying depend on browser support and permission.

## Reproducing the checks

Run `npm.cmd run build` and then `npm.cmd test` with Chrome installed. The tests start the production server on a disposable port and check the rules, assets, HTTP behavior, film and gameplay entry. The separate performance script starts its own Vite preview on port 4173. For the desktop, touch and campaign scripts run the development server on port 5173.

The campaign test uses a controlled animation clock, keyboard, drag and DOM interactions. Only development builds with `?testSol` expose a read-only copy of gameplay state. The touch and performance tests stage a saved checkpoint to isolate vehicle checks.

| Command | Result on 14 December 2026 |
| --- | --- |
| `node test-sol.mjs` | Passed both variants, reserve balance, objective order, duplicate XP protection, ranks, map generation, collisions, vehicle checkpoints and invalid or unavailable storage. |
| `npm.cmd test` | Passed the original transport, restart, chapters, seeking, brief, fullscreen, orbit and clean recording checks. All six regenerated 1080p JPEGs matched commit `417c885` byte for byte at 2, 12, 23, 34, 43 and 57 seconds. |
| `node playback.mjs` | Passed all six film chapters, stopping at 60 s. Counted 3,475 animation callbacks in 60.01 s at 1920 × 1080. |
| `node test-game.mjs` | Passed mouse lock acquisition and release, Escape, map scales, journal, simulated hidden tab, repeat mode changes, identical film frame after return, header at seven widths, multitouch walking and driving, cockpit, brake, emergency recovery, rotation and WebGL startup fallback. |
| `node test-campaign.mjs` | Passed First Landing from the commons through all six missions. The PNG reported 1,200 XP, 7/10 locations, 100% stability and 2m 28s active time. Free exploration reached all ten locations and 1,350 XP. Checked reload and Winter Watch restart. |
| `npm.cmd run build` | Passed. Vite warns about a 615.98 kB minified JavaScript bundle, 172.73 kB gzip. The static output is in `dist/`. |
| `node test-performance.mjs` | Passed production startup, driving, simulated focus loss, pause and return to the film. |

## Performance and limits

The production test counted animation frames during active play in headless Chrome at 1366 × 768, with Intel UHD Graphics via ANGLE/D3D11. After a one-second warmup, the commons averaged **115.7 FPS** (926 frames in 8.0044 s) and driving averaged **51.8 FPS** (415 frames in 8.0119 s). These short browser samples measure animation callbacks. Displayed frames and sustained performance can differ with device, power mode and background load.

- Touch checks used Chrome emulation at 390 × 844 and 844 × 390. Physical phones, Safari, native share sheets and clipboard permission flows still need device testing.
- The automated route runs directly to known targets and skips reading and decision time. The 5–10 minute first-player target needs human playtesting. Winter Watch was checked in the rules tests and at browser restart. Only First Landing was driven end to end.
- The commons and crop gallery are enterable. Other facilities use exterior panels. Simple footprints leave some small decorative props without collision. Airlock transfers, reserves and vehicle handling are simplified for play.

## Implementation record

The original campaign branch added 21 files and changed nine relative to `417c885`, including five gameplay screenshots. For the subsequent crew registration release, see [Railway database and dashboard setup](README.md#railway).

Codex session counters for the two gameplay work periods through 2026-12-14 at 06:16:54 UTC show **34,106,508 tokens processed**. Of 34,051,919 input tokens, 33,553,408 were cached and 498,511 uncached, a 98.54% input cache hit rate. Output was 54,589 tokens. The combined development and test time at that snapshot was 34 min 40 s. This excludes earlier film work, the overnight gap and the final handoff after the snapshot. The log combines development and testing and supplies no actual subscription charge.
