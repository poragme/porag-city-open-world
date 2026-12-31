# Porag City — Open World

A GTA-style open-world web game by Porag Apps, built with Three.js.
Play in the browser: walk as the hero, drive cars, sail a boat on the river,
fly a helicopter, a propeller plane and a fighter jet, finish missions and
earn TK. Police chase and fine you if you cause trouble — there is no
fighting or shooting.

## Screenshots

![Porag City menu](screenshots/01-menu.jpg)

![Walking in Porag City](screenshots/02-walk-town.jpg)

![Driving in Porag City](screenshots/03-driving.jpg)

## v4 design + movement

- New look: richer sky/sun/fog, warmer tone mapping, muted grass and
  pastel building tints, shop signs and striped awnings facing the street,
  smaller cleaner HUD/minimap, menu over a live city backdrop, vignette grade
- Closer, lower third-person camera with smooth lag, speed FOV kick and
  building collision pull-in
- On-foot movement: smooth acceleration, walk/run/sprint gaits with
  idle-walk animation blending, turn lean, forward lean, jump with
  landing squash, camera gently follows behind while running forward
- Cars: steering smoothing, acceleration taper, stronger braking,
  handbrake drift (Space while steering), body roll and pitch
- NPCs turn smoothly; train accelerates gently and sways

## World

- Big map (about 920 x 920 m): main town, New Town in the east, two villages,
  highways, river with two bridges, airport, fields and hills
- Downtown tall buildings (Porag Tower, City Plaza, Hotel Porag, Trade Centre)
  and new house types in town and villages
- Porag Bank you can walk inside: counters, staff, waiting chairs, vault.
  The bank deposit mission is finished at a counter inside
- Railway across the whole map with Porag Station and New Town Station,
  level crossings with barriers and flashing lights, and a moving train
  you can ride (press E near the stopped train)
- Friendly army base in the south-east: parade ground, soldiers, tents,
  barracks, flag and army trucks (no weapons, delivery mission)
- Police station, highway patrol cars and three police checkpoints;
  wanted stars (up to 5) rise for speeding, crashes, checkpoint running
  and spraying people, and slowly fall when you stay away from police
- About 229 people: town and market crowds, shoppers, talking groups,
  school children, station passengers, village people, soldiers, police
- About 84 parked drivable cars plus 14 traffic cars, police cars and
  army trucks, with night headlights. Car doors open when you get in/out
- Toy Water Blaster (hold F): spray water, pop balloons for TK, people
  jump and laugh when wet. Press G near a person to wave hello.
  There is no fighting, hitting or shooting
- 13 missions: delivery, balloon splash, taxi, bank deposit inside,
  village visit, checkpoint race, boat delivery, airport run, helicopter
  ring, school delivery, jet flight, army delivery, New Town trip

## Controls

| Key | Action |
|---|---|
| W A S D | Move / drive |
| Shift | Run |
| Space | Jump / brake / fly up |
| C | Fly down |
| E | Enter / exit vehicle, bank door, ride train |
| F (hold) | Spray toy Water Blaster |
| G | Wave hello to a nearby person |
| H | Horn |
| M | Big map |
| P | Pause / help |
| Mouse drag + wheel | Camera / zoom |

Touch buttons appear on phones/tablets.

## Run locally

Serve the folder with any static server, e.g. `python3 -m http.server`, then
open `http://localhost:8000`. (ES modules need http, not file://.)

## Credits / licences

- Player character (v3): new look — black cap, sunglasses, beard, navy
  hooded jacket over a red tee, cargo trousers and sneakers. Quaternius
  "Ultimate Animated Character Pack" Casual2_Male (CC0), re-proportioned
  and repainted in Blender (see `assets/models-v3/CHARACTER-V3.md`).
- People and soldiers (v3): Quaternius Ultimate Animated Character Pack
  (CC0), converted FBX to GLB with Walk/Idle clips.
- Train and tall buildings (v3): Kenney Train Kit and Kenney City Kit
  (Commercial), both CC0 (opengameart.org).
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
