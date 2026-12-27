# Hero Jacket character (Porag City v2 player)

- File: `hero-jacket.glb` — single mesh, vertex colours, no textures.
- Route: converter generation attempted first (1 reference image; SF3D and
  Hunyuan3D-2mini both refused: free ZeroGPU quota exhausted that day), then
  CC0 fallback as instructed.
- Source: Quaternius "Ultimate Animated Character Pack" (Nov 2019),
  `Suit_Male` rigged/animated character — licence CC0 1.0 (public domain,
  no attribution required). Original design; no Rockstar/GTA assets.
- Changes in Blender: grown-man re-proportioning (longer legs/torso, broader
  shoulders, smaller head/hands), vertex-colour repaint (dark brown jacket,
  white tee, blue jeans, dark sneakers with pale soles, clean face, black
  hair, tie removed by repaint/flattening), added jacket geometry weighted to
  the rig: open front panels + zipper strips, raised collar, hem band,
  jeans ankle cuffs, sneaker/sole boxes.
- Animation clips: `Walk` (Quaternius walk cycle), `Idle`, `Run`
  (Walk retimed faster). Arms swing at the sides; verified in renders.
- Bones: 21 (Bone root, Body, Hips, Abdomen, Torso, Neck, Head,
  Shoulder/UpperArm/LowerArm/Fist L+R, UpperLeg/LowerLeg/Foot L+R).
- Size: 7,350 tris, 3,865 verts, 353,712 bytes (~346 KB).
- Dimensions: 1.8 m tall, Y-up, origin at feet (bbox y 0..1.8 in glTF),
  loads like `assets/porag-hero.glb` (clip name `Walk`).
- Previews: `screenshots/v2-character-preview.png` (front idle),
  `screenshots/v2-character-walk.png` (side walk mid-stride); back view
  checked during build (jacket back + raised collar).
- Honest quality: clean stylized low-poly man, not photoreal GTA. Head is
  still slightly large and hands are simple fists; jacket/tee/jeans/sneakers
  read clearly at game distance and the walk cycle is the proven Quaternius one.
