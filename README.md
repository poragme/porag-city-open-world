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

- Hero character: Fuad's own Meshy model, dressed/rigged for Porag games.
- Vehicle models (police car, sedan, sports car, pickup, helicopter, plane,
  fighter jet, speed boat): CC0 1.0 models from the
  [Mint free CC0 3D model library](https://mint.gg/free-3d-models)
  (catalog: github.com/mintdotgg/free-3d-models), decimated and
  texture-resized for web performance.
- People NPC models: Quaternius Ultimate Animated Character Pack (CC0),
  converted to GLB and decimated.
- Three.js (MIT licence), vendored in `lib/`.
- Town, village, buildings, textures: procedural code in `game.js`,
  grown from Fuad's Wren Hollow Three.js town scene.

Stylized-real low-poly look, designed to run on modest PCs (integrated
graphics, 8 GB RAM) in a desktop browser.
