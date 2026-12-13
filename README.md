# Project Mars — Engineering a Second Home

A silent, one-minute WebGL film and orbital site viewer for an imagined 100-person settlement in Arcadia Planitia, circa 2070. The artwork, terrain, dust, construction equipment, buildings and interiors are generated locally. No external assets, API keys or application backend are required at runtime.

## Start

Use Node.js 22.12+ or 24 and a browser with WebGL 2 and hardware acceleration. From this folder run the following commands.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [localhost:5173](http://localhost:5173/). The server listens on localhost only. Press Ctrl+C in its terminal to stop it. On macOS or Linux use `npm` in place of `npm.cmd`. Run `npm.cmd run build` to produce the static `dist` directory and `npm.cmd run preview` to serve that build locally.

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

[Survey](previews/mars-2.jpg) · [Robotic buildout](previews/mars-12.jpg) · [Life support](previews/mars-23.jpg) · [Crops](previews/mars-34.jpg) · [Commons](previews/mars-43.jpg) · [Aerial](previews/mars-57.jpg)

With the dev server running and Chrome installed, run `npm.cmd test` to check playback, restart image equality, controls, fullscreen, the site guide and clean capture. It regenerates the six preview JPEGs and writes inspection frames to `checks/`. Run `node playback.mjs` separately for a timed 1080p playback test. Set `BROWSER_CHANNEL` to `msedge` to test with Edge instead.

## Project map

- `main.js` controls the renderer, camera paths, light, clock and orbit mode.
- `terrain.js` creates multiscale terrain, rock fields, atmosphere and dust.
- `forms.js`, `settlement.js`, `machines.js` and `interiors.js` build the scene and animate components.
- `index.html`, `style.css` and `ui.js` supply the player, site guide and resource estimates.

The six ten-second shots use dissolves in a shared 3D site. Time-lapse assembly, sectional views and flow bands explain the design. This is an illustrative model with fixed daily assumptions. It does not simulate life-support control, structural loads or mission safety.
