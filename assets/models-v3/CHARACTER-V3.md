# Hero V3 character (Porag City v3 player)

- File: `hero-v3.glb` — single mesh, vertex colours, no textures, 336,764 bytes (~329 KB).
- Source: Quaternius "Ultimate Animated Character Pack" (Nov 2019),
  `Casual2_Male` rigged/animated character — licence CC0 1.0 (public domain,
  no attribution required). Original design; no Rockstar/GTA assets, no weapons.
- Clearly different from v2 (brown jacket / white tee / blue jeans): black cap
  with crimson brim, black sunglasses, jaw beard, deeper brown skin, navy
  hooded jacket (open front panels, silver zipper strips, collar, hem band,
  chest pocket) over a crimson tee, charcoal cargo trousers (thigh pockets,
  ankle cuffs), white/red sneakers, wristwatch band.
- Changes in Blender: grown-man re-proportioning of the chibi source
  (piecewise height/width/depth mapping applied to mesh + bones: longer legs,
  narrower torso/head, smaller fists), vertex-colour repaint (long jacket
  sleeves painted over the short-sleeve arms, tee front painted on the torso),
  added geometry weighted to the rig: cap crown/brim/button, sunglasses
  (lenses/bridge/temples), beard band, hood, jacket panels/zippers/collar/hem,
  belt buckle, cargo pockets, ankle cuffs, sneaker soles/toe caps/stripes.
- Animation clips: `Walk` (Quaternius walk cycle, 1.29 s), `Idle` (4.21 s),
  `Run` (Walk retimed faster, 0.71 s). Arms swing at the sides; verified in
  renders (front idle + side walk mid-stride).
- Bones: 21 (Bone root, Body, Hips, Abdomen, Torso, Neck, Head,
  Shoulder/UpperArm/LowerArm/Fist L+R, UpperLeg/LowerLeg/Foot L+R).
- Size: 6,808 tris, 3,577 verts.
- Dimensions: 1.8 m tall incl. cap, Y-up, origin at feet (glTF bbox
  y 0..1.8, x -0.726..0.726 T-pose), loads like `assets/models-v2/hero-jacket.glb`
  (single skinned mesh, COLOR_0 vertex colours, clip names Walk/Idle/Run).
- Previews: `screenshots/v3-character-preview.png` (front idle close-up),
  `screenshots/v3-character-walk.png` (side walk mid-stride).
- Honest quality: clean stylized low-poly man, not photoreal GTA. Head is
  still boxy/wide and hands are simple fists; jacket panels are slab-like.
  Cap, sunglasses, beard, jacket/tee/cargos/sneakers read clearly at game
  distance and the walk cycle is the proven Quaternius one.
