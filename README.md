# My Little World

A child's crayon drawing that draws itself stroke by stroke, wakes up into a tiny playable 3D planet you can drive around, and zooms out to the whole universe before looping seamlessly back through the sun's eye.

**[Play My Little World Live](https://tejapriyan.github.io/my-little-world/)**

![My Little World preview](og-image.png)

## Highlights

- **Self-Drawing Crayon Art** — Procedural wax-crayon strokes with paper grain sketch the scene right onto textured paper.
- **Pop-Up 3D Planet** — Press **Wake it up** to fold the sheet into a living miniature globe with boiling hand-inked toon outlines.
- **Living Weather & Four Seasons** — Drag the smiling sun from dawn to starry night, cycle Summer / Autumn / Winter / Spring, tap clouds for rain or snow, and watch rainbows appear after a shower.
- **Drive & Star Quest** — Take the wheel with `WASD` / arrow keys (or the touch joystick), honk with `Space`, and collect five golden stars.
- **12 Addable 3D Toys** — Place a dog, cat, duck, hot-air balloon, rocket, snowman, UFO, windmill, friend, sky whale, fireworks castle, and dinosaur — saved locally in your browser.
- **9-Scale Cosmic Zoom Loop** — Travel from the drawing and an artist's desk to your planet, a 7-world solar system (showing your live customized planet), a 30,000-star galaxy, the cosmic web of galaxies, and right back through the glint in the sun's eye.
- **Zero-Asset Procedural Audio** — Synthesized music box, birds, crickets, rain, car engine, and playful sound effects generated in real time via Web Audio API.
- **Postcards & Sharing** — Capture a framed PNG postcard from any view (`P`) or share your little world with friends.

## Controls & Shortcuts

| Action | Mouse / Touch | Keyboard |
|---|---|---|
| Spin world / space | Drag | — |
| Interact with objects | Tap house, tree, car, pond, grass, cloud, or toys | — |
| Change time of day | Drag the sun | `N` (Day / Night) |
| Drive the car | Tap **Drive** + red steering stick | `WASD` or `Arrow Keys` |
| Honk horn | Tap car or **Honk** | `Space` (while driving) |
| Zoom across 9 scales | Scroll, pinch, or zoom ladder | `+` / `-` |
| Cycle seasons | Season button | `E` |
| Rain / Snow | Tap cloud or Rain button | `R` |
| Guided cosmic tour | **Zoom out** button | `T` |
| Back home | **Back home** button | `H` |
| Sound on / off | Top-right speaker button | `M` |
| Save postcard | Top-right postcard button | `P` |
| Help / Replay / Share | Top-right `?` button | `?` |

## Build & Run Locally

Open `index.html` directly in any modern browser, or serve locally:

```bash
python -m http.server 8000
```

After editing files inside `src/`, rebuild the standalone `index.html`:

```bash
python build.py
```

## Project Structure

| File / Folder | Purpose |
|---|---|
| `index.html` | Compiled single-file production bundle built from `src/` |
| `src/page.html` | Layout, crayon-sticker CSS, SEO/GEO JSON-LD, Three.js loader with CDN fallback |
| `src/00-util.js` | Helpers, deterministic RNG, easing curves, timers, and shared state |
| `src/10-crayon.js` | Procedural wax-crayon engine, indoor room scene, and sun's-eye zoom |
| `src/20-engine.js` | Three.js WebGL setup, toon shading, boiling ink outlines, GPU disposal, context-loss recovery |
| `src/30-planet.js` | Paper-to-planet deformation mesh, road, pond, fence, flowers, and grass |
| `src/31-home.js` | Interactive 3D house, seasonal apple tree, and spherical-surface car |
| `src/32-sky.js` | Sun, moon, stars, clouds, rain/snow, rainbow, fireflies, butterflies, birds, fireworks |
| `src/33-things.js` | 12 interactive 3D creations with `localStorage` persistence and 5-star driving quest |
| `src/40-space.js` | Solar system (live planet sync), spiral galaxy, and cosmic web with interactive orbit drag |
| `src/50-sound.js` | Real-time Web Audio synthesizer with automatic background-tab pause |
| `src/60-ui.js` | Sticker toolbar, zoom ladder, toy picker, help/replay/share dialog, and composite postcard exporter |
| `src/90-main.js` | Camera choreography, controls, wake-up transition, and main render loop |
| `build.py` | Bundles `src/` into `index.html` |
| `robots.txt`, `sitemap.xml` | Search engine & AI crawler indexing directives |
| `llms.txt`, `llms-full.txt` | Generative Engine Optimization (GEO) context files for LLMs & AI search |
| `manifest.webmanifest`, `og-image.png`, `icon-*.png` | PWA manifest and social preview assets |

## Credits & License

- Built with [Three.js](https://threejs.org) (MIT License) and the [Schoolbell](https://fonts.google.com/specimen/Schoolbell) & [Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand) fonts from Google Fonts.
- Licensed under the [MIT License](LICENSE).
