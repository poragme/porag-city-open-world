# Porag City — Open World

A GTA-style open-world web game by Porag Apps, built with Three.js.
Play in the browser: walk as the hero, drive cars, sail a boat on the river,
fly a helicopter, a propeller plane and a fighter jet, finish missions and
earn TK. Police chase and fine you if you cause trouble — there is no
fighting or shooting.

## World

- Town with shops, market stalls, park with gazebo and pond
- Porag Bank and Police Station (with officers and police cars)
- Village with homes, mosque, school, pond and fields
- River with bridge, docks and speed boats
- Airport with runway, terminal, control tower, plane, fighter jet, helicopter
- Walking people, traffic cars, day/night cycle, minimap + big map (M)
- 10 missions: delivery, taxi, bank deposit, village visit, checkpoint race,
  boat delivery, airport run, helicopter ring, school delivery, jet flight

## Controls

| Key | Action |
|---|---|
| W A S D | Move / drive |
| Shift | Run |
| Space | Jump / brake / fly up |
| C | Fly down |
| E | Enter / exit vehicle |
| H | Horn |
| M | Big map |
| P | Pause / help |
| Mouse drag + wheel | Camera / zoom |

Touch buttons appear on phones/tablets.

## Run locally

Serve the folder with any static server, e.g. `python3 -m http.server`, then
open `http://localhost:8000`. (ES modules need http, not file://.)

## Credits / licences

- Player character (v2): original GTA-style jacket man — Quaternius
  "Ultimate Animated Character Pack" Suit_Male (CC0), re-proportioned and
  repainted in Blender with added jacket geometry (see
  `assets/models-v2/CHARACTER.md`). Converter generation was attempted first;
  free HF quota was exhausted that day.
- Buildings/props (v2): real GLB models, no code-built boxes in main views.
  Village house, bank and tree were generated with Fuad's own
  [Porag 2D to 3D AI](https://poragme.github.io/porag-2d-to-3d-ai/)
  converter pipeline (Hunyuan3D-2mini engine; SF3D quota was exhausted, and
  the generated shop failed on quota so shops are CC0). Shops, houses,
  police station block, pine, lamp, bench and crate: Kenney packs (CC0).
  Mosque: Mint CC0 library. Market stall: Quaternius via Poly Pizza (CC0).
  Full per-file provenance: `assets/models-v2/CREDITS.md`.
- Vehicle models (police car, sedan, sports car, pickup, helicopter, plane,
  fighter jet, speed boat): CC0 1.0 models from the
  [Mint free CC0 3D model library](https://mint.gg/free-3d-models)
  (catalog: github.com/mintdotgg/free-3d-models), decimated and
  texture-resized for web performance.
- People NPC models: Quaternius Ultimate Animated Character Pack (CC0),
  converted to GLB and decimated.
- Three.js (MIT licence), vendored in `lib/`.
- Roads, ground, water, sky, lighting and small props: procedural code in
  `game.js`, grown from Fuad's Wren Hollow Three.js town scene.

Stylized-real low-poly look, designed to run on modest PCs (integrated
graphics, 8 GB RAM) in a desktop browser.
