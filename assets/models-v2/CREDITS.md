# Porag City v2 — models-v2 inventory & credits

All models: GLB (glTF 2.0 binary), Y-up, origin at ground centre (min Y = 0,
X/Z centred), front faces **+Z** at rotation 0 (so in three.js, rotate
`rotation.y = Math.PI` if your placement code assumes front = -Z).
Bounding boxes below are metres at scale 1, X (width) × Y (height) × Z (depth).
No animations in any file. Textures are embedded and ≤512px.
Total: 15 GLBs, 1,737 KB (~1.7 MB). Every file verified parsing with the
project's own three.js `GLTFLoader` (node headless) and rendered front+iso in
Blender — see `preview-contact-sheet.jpg`. Parse result: **15/15 OK**.

## A. Generated with Fuad's Porag 2D to 3D AI converter

Pipeline reused exactly as in `~/workspace/porag-2d-to-3d-ai/site/app.js`
(https://poragme.github.io/porag-2d-to-3d-ai/): Gradio queue calls to the
Hugging Face Spaces behind the site. Reference images were AI-generated
(Muse image tool) as clean single-object low-poly renders on plain white
backgrounds, background made transparent by flood-fill, then sent to the
converter. Copies: `reference-images/`.

Generation attempts (2026-12-27, ~22:28–22:30 Asia/Dhaka):

| Attempt | Backend | Result |
|---|---|---|
| gen-house | SF3D (stabilityai/stable-fast-3d) | FAILED: "You have exceeded your ZeroGPU quota (60s requested vs. 83s left). Try again in 17:04:59" |
| gen-house | Hunyuan3D-2mini (frogleo/Image-to-3D) fallback | **SUCCESS** (white shape mesh, 10,000 tris raw) |
| gen-shop | Hunyuan3D-2mini (SF3D skipped, quota known exhausted) | FAILED quota (40s vs 57s left), retry also FAILED (40s vs 24s left, reset ~16h) → CC0 shops used instead (shop1–3 below) |
| gen-bank | Hunyuan3D-2mini | **SUCCESS** (10,000 tris raw) |
| gen-tree | Hunyuan3D-2mini | **SUCCESS** (12,702 tris raw) |

So: **4 reference images, 3 successful generations, all via Hunyuan3D-2mini**
(the converter's second engine); SF3D quota was already exhausted.
Hunyuan returns an untextured shape, so colour was applied the same way
Fuad's site does it — front projection of the reference photo onto the mesh —
implemented here as planar-projection UVs + the reference image as a 512px
texture (sharper than the site's vertex colours; back face mirrors the front,
side walls smear edge colours, exactly like the site's method).
Processing in Blender headless: decimate, scale to real metres, ground-centre
origin. gen-tree additionally voxel-remeshed (0.06) before decimation because
the raw Hunyuan leaf soup would not collapse-decimate.

| File | Tris | Size | BBox m (X×Y×Z) | Notes |
|---|---|---|---|---|
| gen-house.glb | 6,000 | 181 KB | 7.00 × 6.18 × 6.57 | Village house, red corrugated tin roof, porch, green shutters. Front texture has some projection smear around porch/windows; shape itself is clean (render-checked, not melted). 1 material, 512px JPEG texture. |
| gen-bank.glb | 6,000 | 170 KB | 13.00 × 12.10 × 14.61 | Columned bank, pediment, steps. Shape excellent. Deep (14.6m) — scale ~0.85 if the plot is tight. 1 material, 512px JPEG. |
| gen-tree.glb | 2,000 | 255 KB | 6.86 × 6.50 × 5.99 | Leafy mango-type tree, big canopy, short trunk. Flat-shaded facets. 1 material, 512px JPEG. Instancing hundreds is OK at 2k tris. |

Licence note: generated from our own reference images via the public
Hunyuan3D-2mini Space (same backend Fuad's converter uses); no third-party
model licence applies to these three.

## B. CC0 library models (fallback / remaining categories)

All downloaded without sign-in; licence verified on the source page and in
the pack's included `License.txt` (Kenney) / model page (Poly Pizza, Mint).

| File | Source (original model) | Author | Licence | Tris | Size | BBox m | Notes |
|---|---|---|---|---|---|---|---|
| shop1.glb | https://kenney.nl/assets/city-kit-commercial (`building-c`) | Kenney | CC0 1.0 | 1,195 | 80 KB | 8.50 × 8.59 × 10.49 | 2-storey town building, orange variation-b palette swapped in, planter bushes at door. 512px palette PNG. |
| shop2.glb | https://kenney.nl/assets/city-kit-commercial (`building-e`) | Kenney | CC0 1.0 | 1,509 | 98 KB | 11.00 × 5.99 × 6.76 | Wide low shop with entrance awning, variation-b. |
| shop3.glb | https://kenney.nl/assets/city-kit-commercial (`building-i`) | Kenney | CC0 1.0 | 2,544 | 154 KB | 10.00 × 13.55 × 10.50 | 3-storey town building, ground-floor shopfront, variation-b. Tall — scale 0.75 for a 2-storey feel. |
| house2.glb | https://kenney.nl/assets/city-kit-suburban (`building-type-h`) | Kenney | CC0 1.0 | 770 | 56 KB | 8.00 × 4.54 × 5.64 | Small village house, orange variation-b. (Solar panels are on the back roof slope.) |
| house3.glb | https://kenney.nl/assets/city-kit-suburban (`building-type-a`) | Kenney | CC0 1.0 | 1,174 | 78 KB | 9.00 × 5.77 × 7.12 | Village house, green roof (embedded variation-a). |
| police.glb | https://kenney.nl/assets/city-kit-commercial (`building-k`) | Kenney | CC0 1.0 | 2,960 | 179 KB | 16.00 × 11.29 × 7.23 | Long 2-storey civic building, grey/blue variation-a, ground-floor frontage with yellow band — add a POLICE sign in game. No true "police station" CC0 model found; this is the closest civic block. |
| mosque.glb | https://mint.gg/free-3d-models/modern-minimalist-mosque ("Modern Minimalist Mosque", direct GLB https://mint.gg/free-3d-models/download/modern-minimalist-mosque.glb) | Mint (AI-generated library model) | CC0 1.0 | 7,000 | 354 KB | 15.00 × 12.01 × 15.14 | White mosque, gold dome + small minaret with crescent, on a base plate (included in bbox). Decimated 18,876 → 7,000 tris, textures capped 512px (3 JPEGs). Very pale — will read better under game sun/shadows than in the flat preview. |
| tree-pine.glb | https://kenney.nl/assets/nature-kit (`tree_pineDefaultA`) | Kenney | CC0 1.0 | 230 | 16 KB | 2.41 × 7.00 × 2.41 | Pine, flat colour materials (no texture), tinted greener than stock teal. |
| lamp.glb | https://kenney.nl/assets/city-kit-roads (`light-curved`) | Kenney | CC0 1.0 | 92 | 18 KB | 0.41 × 5.50 × 1.83 | Curved street lamp; arm extends toward +Z (over the road if front faces road). No emissive head material — add glow sprite/light in game. |
| bench.glb | https://kenney.nl/assets/furniture-kit (`bench`) | Kenney | CC0 1.0 | 170 | 10 KB | 1.69 × 0.90 × 0.38 | Park bench. Stock model is a single-seat bench; stretched ×2.2 on X to bench length. Flat colour, no texture. |
| stall.glb | https://poly.pizza/m/DGIM5HGISb ("Market Stand") | Quaternius | CC0 1.0 (Public Domain, stated on model page) | 1,548 | 83 KB | 3.00 × 2.65 × 2.40 | Wooden market stall, red/cream striped canopy, 4 flat-colour materials, no texture/UVs. |
| crate.glb | https://kenney.nl/assets/furniture-kit (`cardboardBoxClosed`) | Kenney | CC0 1.0 | 60 | 5 KB | 0.90 × 1.19 × 0.90 | Cardboard box (one flap up) — market/shop prop. Flat colour. |

## Processing summary

Blender 4.0.2 headless: import → join → decimate (buildings ≤7k tris,
gen-tree 2k) → Kenney variation texture swap where noted → scale to real-world
metres → rotate so front = +Z → translate origin to ground centre → export
GLB. No code-built/box geometry anywhere: every mesh is either
converter-generated or a downloaded CC0 model.

## Gaps / honest notes

- **gen-shop failed** (quota, see table A) — shops are Kenney CC0 instead.
  Re-running the shop reference (`reference-images/gen-shop-ref-FAILED-quota.jpg`)
  through the converter tomorrow would complete the generated set.
- No dedicated police-station or bank CC0 model was needed/found: bank is
  generated, police is a civic Kenney block + in-game sign.
- Quaternius building packs were not used (Downtown MegaKit is a 223 MB
  download; Kenney covered the slots at far smaller size). Poly Pizza used
  for the stall only, licence checked on its own page.
