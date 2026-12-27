# My Little World

A child's crayon drawing that draws itself stroke by stroke, wakes up into a tiny playable 3D planet you can drive around, and zooms out to the whole universe before looping seamlessly back through the sun's eye.

**[Play My Little World Live — https://mylittleworld1.vercel.app/](https://mylittleworld1.vercel.app/)**

![My Little World preview](og-image.png)

## Highlights

- **Self-Drawing Crayon Art** — Procedural wax-crayon strokes with paper grain sketch the scene right onto textured paper.
- **Pop-Up 3D Planet** — Press **Wake it up** to fold the sheet into a living miniature globe with boiling hand-inked toon outlines.
- **Living Weather & Four Seasons** — Drag the smiling sun from dawn to starry night, cycle Summer / Autumn / Winter / Spring, tap clouds for rain or snow, and watch rainbows appear after a shower.
- **Drive & Star Quest** — Take the wheel with `WASD` / arrow keys (or the touch joystick), honk with `Space`, and collect five golden stars.
- **12 Addable 3D Toys** — Place a dog, cat, duck, hot-air balloon, rocket, snowman, UFO, windmill, friend, sky whale, fireworks castle, and dinosaur — saved locally in your browser.
- **9-Scale Cosmic Zoom Loop** — Travel from the drawing and an artist's desk to your planet, a 7-world solar system (showing your live customized planet), a 30,000-star galaxy, the cosmic web of galaxies, and right back through the glint in the sun's eye.
- **Zero-Asset Procedural Audio** — Synthesized music box, birds, crickets, rain, car engine, and playful sound effects generated in real time via Web Audio API.
- **Postcards & Sharing** — Capture a framed PNG postcard from any view (`P`) or share the live link with friends.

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

## Security, Anti-Copying & AI Opt-Out

- **HTTP Security Headers (`vercel.json`):** Strict `Content-Security-Policy` (`frame-ancestors 'none'`), HSTS preload, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`/`CORP`, and direct blocking of `/src/*` and `/build.py`.
- **AI & Scraper Blocking:** Explicit opt-out across [`robots.txt`](robots.txt), [`ai.txt`](ai.txt), [`.well-known/tdmrep.json`](.well-known/tdmrep.json), `X-Robots-Tag: noai, noimageai`, `TDM-Reservation: 1`, and HTML `<meta name="robots" content="..., noai, noimageai">`.
- **Security Policy:** See [`SECURITY.md`](SECURITY.md) and [`.well-known/security.txt`](.well-known/security.txt).

## Copyright & License

**Copyright © 2026 Teja Priyan. All Rights Reserved.**

This project, its source code, artwork, shaders, audio synthesis, and live website ([https://mylittleworld1.vercel.app/](https://mylittleworld1.vercel.app/)) are proprietary. **No copying, redistribution, mirroring, scraping, or AI/ML training is permitted** without explicit prior written permission from the author. See [`LICENSE`](LICENSE) for full legal terms.

Third-party external dependencies loaded via CDN: [Three.js](https://threejs.org) (MIT) and [Schoolbell](https://fonts.google.com/specimen/Schoolbell) & [Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand) via Google Fonts.
