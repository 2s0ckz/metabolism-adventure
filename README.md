# Metabolism Adventure — Glycolysis Valley & the Citric Acid Roundabout (playable prototype)

**Play it now:** <https://2s0ckz.github.io/metabolism-adventure/> (desktop with keyboard and mouse, or phone and
tablet with touch: left joystick walks, push it to the rim to run, drag anywhere else to look, round buttons for
Inspect, Map and Missions; long-press Map for sound and graphics settings).

A third-person 3D browser game for learning metabolic pathways the way you learn a city: metabolites are
permanent places, enzyme reactions are the roads between them, and you walk the routes until you know them.

Two worlds are built, one above the other:

- **Glycolysis Valley**, candy country: the ten glycolytic reactions from glucose to pyruvate, the glycogen
  branch, the pentose phosphate pathway, the 2,3-BPG shunt and the gluconeogenesis bypasses, in a pastel
  meadow with lollipop and cotton-candy trees, gumdrop shrubs, candy canes jutting out of the grass and
  upside-down ice-cream cones standing in the meadow.
- **The Citric Acid Roundabout**, above the clouds: aerobic metabolism lives up in the air. South-east of
  Pyruvate Junction the valley ends at a cliff, the mitochondrial membrane (arches mark where each road
  crosses it), and from there the roads are wooden plank walkways with railings over a sea of golden-hour
  cloud. The eight reactions of the citric acid cycle run clockwise around a ring of railed plank decks, each with
  its building (castle, great wheel, forge, Complex II power station, well…); the only other things out
  there are the clouds and giant citrus slices (lemon, orange, lime, grapefruit) resting on them. The
  roundabout has its own music.

## Run it

### Option A: no install (Windows, nothing but PowerShell)

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```

Then open <http://localhost:5173/>. The game is plain ES modules. Three.js comes from a pinned CDN build and
the photoscanned models and materials stream from Poly Haven's CDN at 1k resolution (roughly 60 MB on first
load, cached by the browser afterwards), so an internet connection is needed. A loading screen counts the
assets in.

Any static file server works too (`npx serve .`, `python -m http.server 5173`, VS Code Live Server…).
Opening `index.html` directly from disk will **not** work because browsers block module scripts on `file://`.

### Option B: Vite (if you have Node 18+)

```powershell
npm install
npm run dev        # dev server with hot reload
npm run build      # static bundle in dist/
npm run check      # validates the biochemistry graph and mission definitions (no browser needed)
```

## Controls

| Key | Action |
| --- | --- |
| `W A S D` or arrow keys | Walk along the roads, relative to where you are looking |
| `Shift` | Run |
| `Space` | Jump (the only way past a road-closed barricade; a Jump button on touch) |
| Look around | Drag the view with the mouse (dragging grabs the world, so drag right to turn left); or click the view once to capture the mouse and look freely (`Esc` releases it). On touch, dragging grabs the world in both axes: drag right to turn left, drag down to look up |
| `E` | Inspect the nearest plaza (metabolite) or road (enzyme) |
| `M` | Toggle the minimap |
| `Tab` | Mission board |
| `H` | Hint (on missions that allow it) |
| `T` | Sound on / off |
| `Q` | Graphics quality: medium (default) → low → high (ambient occlusion + depth of field; needs a strong GPU) |
| `Esc` | Close dialogs |

## What works

- **Movement on the pathways only.** The explorer can walk only on reaction roads and plaza rings (each plaza
  is a roundabout around its landmark). The position is projected onto the nearest walkable strip every
  frame, so every journey is a sequence of real reactions, which is what builds the mental map.
- **One-way roads are one-way.** An irreversible reaction (hexokinase, PFK-1, pyruvate kinase, PDH, the
  bypasses…) physically cannot be walked against its arrow: you are stopped with a note on why. The first few
  metres past the plaza are a grace zone where you can still back out; once committed, to come back you need
  the bypass road, exactly as the cell does. (Any plaza with no walkable way back to
  the main loop would offer a “walk back”; with the kingdom built there are none.)
- **Explorable 3D world** of 39 metabolite plazas and 48 enzyme roads with direction markers (one-way vs
  reversible), timber signposts listing cofactors, membrane arches at the cliff edge, and iron gates toward
  future worlds. Geography is fixed (`src/data/layout.js`). West of the valley, Orchard and Dairy Lane brings
  the other dietary sugars in: fructose through fructokinase and aldolase B to DHAP (below PFK-1), galactose
  through galactokinase and GALT to glucose-1-phosphate.
- **Districts that look like their names.** Inside each themed circle (`DISTRICTS` in `src/data/layout.js`)
  the candy flora stops and the district's own props take over (`src/world/districts.js`, all procedural,
  flat-shaded and instanced): the Glycogen Warehouse District is a yard of steel sheds, shipping containers,
  crate stacks, sacks on pallets and oil drums on mostly bare ground; the Pentose Phosphate Gardens have
  greenhouses, raised flower beds, clipped topiary, white fences and flowering trees; the fructose end of
  Orchard and Dairy Lane has rows of apple trees, fields of corn in rows, hay bales and rail fences; the
  galactose end has giant milk cartons, milk churns, cows, white fences and bales. Corn fields and building
  footprints are left clear of meadow grass.
- **Two art directions in one map.** `zoneAt(x, z)` picks the style: the valley is candy country (lollipop
  and cotton-candy trees among the meadow trees, gumdrop shrubs, tilted candy canes in the grass, ice-cream
  cones); the roundabout is cloud country (plank walkways and decks built by `walkwayGeometry` /
  `deckGeometry`, cream and tangerine buildings from `citrusMaterials()`). Beyond the cliff the terrain
  drops forty metres and `buildCloudSea` (`src/world/vegetation.js`) fills the zone with two thousand
  smooth-shaded golden cumulus puffs (clusters of spheres, sized by their distance from the walkways) and
  some three hundred citrus half-slices nestled on their crowns, most standing on the cut edge.
- **Two music beds.** The procedural music switches with the zone: the valley's warm triangle-wave pad in C
  with pentatonic plucks, and the roundabout's airy sine pad an octave up in lydian colours with slower,
  bell-like plucks and fewer birds (`sound.setZone`).
- **Molecule statues.** Every plaza has a ball-and-stick sculpture of its metabolite at the centre, generated
  from the molecule's SMILES string in `src/data/pathways.js` (a small parser builds the atom graph, a 3D force
  layout shapes it, CPK-coloured enamel atoms on bronze bonds), slowly turning on a stone pedestal. Glucose is
  a ring, pyruvate three carbons, glycogen a chain of four rings, acetyl-CoA a long arm: the shape of the stop is
  the shape of the molecule.
- **Stylised pastel art direction.** The whole world shares one pastel palette (`src/world/stylized.js`):
  flat-shaded, solid-colour models rather than photo textures. The terrain is vertex-coloured meadow green
  with soft patches, sand verges and lilac-grey cliffs; roads are sand, plazas pale stone, buildings cream
  plaster, terracotta, slate-blue roofs and warm wood. Trees are procedural blob canopies on bent trunks in
  sage and mint greens with mustard, peach and coral accents (round, tall and conifer species), rocks are
  jittered polyhedra, shrubs are blob clusters; all instanced. Each stop has a building just outside its ring
  on the side away from the roads (tower, windmill, lighthouse, station, silo, warehouse, observatory, furnace,
  bridge, castle, pier). Scanned props (lamps, benches, lanterns, barrels, crates, the pier, gates, doors, the
  statue) keep their silhouettes but are flattened to a single pastel colour sampled from their textures.
- **Lush meadow.** About a million curved, tapered grass blades drawn by one instanced shader
  (`src/world/grass.js`) as clumps of seven: each blade has its own height, arc, twist and phase, bends in
  layered wind, is shaded dark at the root and bright at the tip, lit against the sun with a translucent
  back-glow, with golden patches from a noise field. Density is highest along the paths and chunks far from
  the camera draw fewer clumps, so the near field is solid while the frame stays cheap. Thousands of bright
  flower dots (white, blue, pink, yellow, red) sit among them. About 520 stylised trees stand in open meadow
  along the paths and thicker woods beyond.
- **Lighting and post**: physically based sky with a drifting procedural cloud layer, low warm sun with soft
  shadows, image-based lighting from the sky, lens flare, distance haze, a reflective lake, then bloom, filmic
  tone mapping and a colour grade (warm highlights / cool shadows, vignette, grain). The high setting adds
  ambient occlusion and depth of field.
- **Camera**: first person only, at eye level with a gentle head bob. Buildings and gates are placed on
  whichever side of a plaza has clearance from every road, so nothing stands on a path.
- **Sound design (fully procedural, no audio files)**: wind, birdsong, water near the lake and fountain, fire
  crackle near the furnace, paced footsteps, UI blips, arrival chimes, wrong-turn buzzes, checkpoint bells, a
  mission-complete fanfare, and a soft generative music bed. Starts on the first click or keypress.
- **Minimap**: north-up map of every node and road, highlighted route, blocked roads, visited plazas.
- **Carry the molecule.** Every mission starts with a metabolite on a glowing pad right in front of you; pick
  it up with `E` and it floats in your hands. Every enzyme road you walk transforms what you carry into the
  product (with a burst and a note of the cofactors in and out), so the molecule in your hands is always what
  you really have. On a delivery the destination shows a pad with a translucent ghost of the product due; set
  it down there to finish. (Clinical cases carry nothing: see below.)
- **A flyover where walkways cross.** Where two plank walkways cross away from any deck (PEPCK over PDH just
  past the cliff), the longer one climbs over the other on a little hump-backed bridge with trestle legs, both
  keep their railings unbroken, and the explorer is held on whichever walkway they are on through the crossing
  (`walkwayCrossings`, `bridgeLift` and the `prefer` argument of `clampToNetwork` in `src/world/World.js`).
- **The aldolase split.** At the fructose-1,6-bisphosphate junction, “Split with aldolase” puts the two
  three-carbon fragments down on two pads, GAP beside the GAP road and DHAP beside the DHAP road. You choose
  which to carry; a fragment only accepts its own road (DHAP on the GAP road is a wrong turn), and the run
  only completes once both fragments have been delivered (one glucose, two pyruvates). Walking an aldolase
  road with the whole hexose still in hand splits it on the way and leaves the other fragment at the junction.
- **The yield ledger.** Every transforming road pays out or charges the currencies it really does: ATP, GTP,
  UTP, NADH, FADH2, NADPH and CO2 (`yields` per reaction in `src/data/pathways.js`; cofactors that are merely
  required, like TPP or biotin, are not counted). A "+1 NADH" floats up from the molecule in your hands with
  a spark burst in that currency's colour and a coin chime (a "−1 ATP" sinks, with a falling note), the toast
  lists what the road made, and the mission panel keeps a running tally with the ATP-equivalent once the
  electron transport chain has run (2.5 per NADH, 1.5 per FADH2). Walking a reversible road backwards inverts
  its yield, so the uphill run through reverse GAPDH costs NADH. The glucose run goes two ATP into the red,
  climbs back at phosphoglycerate kinase, and because both trioses are walked ends at +2 ATP, +2 NADH; the
  wheel ends at 3 NADH, 1 FADH2, 1 GTP, 2 CO2, about 10 ATP. The debrief shows the run's yield beside the route.
- **Delivery missions (6)** with route validation on every arrival. Crossing a road closed by a deficiency, or
  taking a fragment down the wrong road, is a wrong turn with an explanation (e.g. “Pyruvate kinase is
  one-way… use the bypass: pyruvate carboxylase then PEPCK”).
  1. *First Delivery* – glucose → pyruvate, fully guided. Split the sugar at the aldolase junction, deliver one
     fragment, walk back for the other (DHAP must pass triose phosphate isomerase on the way), and deliver that too.
  2. *Same Delivery, No Map Lights* – unguided repeat.
  3. *Fetch NADPH from the Gardens* – glucose → ribose-5-P, must use the G6PD road (hint key available).
  4. *Stock the Warehouse* – glucose → glycogen, unguided.
  5. *Through the Mitochondrial Gate* – F1,6-BP → acetyl-CoA, unguided.
  6. *The Way Back* – pyruvate → glucose through the four gluconeogenesis bypass enzymes.
  7. *First Turn of the Great Wheel* – acetyl-CoA once round the cycle to oxaloacetate, guided.
  8. *Round Again, Lights Out* – citrate → malate from memory.
  9. *Odd-Chain Fuel Comes In* – propionyl-CoA → oxaloacetate through propionyl-CoA carboxylase (biotin) and
     methylmalonyl-CoA mutase (B12): anaplerosis.
  10. *Nitrogen Leaves the Kingdom* – glutamate → aspartate: transamination off at α-KG, round the wheel,
      transamination back on at oxaloacetate.
- **Clinical mysteries (21)**: a deficiency closes a road with a solid barricade (pulsing lamp, a heap of the
  backed-up substrate piling up in front of it). You walk the map as the investigator, not as a molecule,
  since in these conditions the substrate never gets past the missing enzyme: it accumulates and is diverted,
  and whatever lies downstream arrives by other routes. Follow the beacon from checkpoint to checkpoint
  (retrieval question at each), jump the barricade with `Space` to see what runs dry beyond it, and finish
  with a debrief listing mechanism, accumulation, deficit, diversions, triggers and findings. The cases cover
  the high-yield conditions of each pathway:
  - *Glycolysis and red cells*: G6PD deficiency, pyruvate kinase deficiency.
  - *Glycogen*: von Gierke (GSD I), McArdle (GSD V), Pompe (GSD II, where no road is closed at all: the
    glycogen that matters is in the lysosome).
  - *Fructose and galactose*: hereditary fructose intolerance, essential fructosuria, classic galactosaemia,
    galactokinase deficiency.
  - *Gluconeogenesis and pyruvate*: fructose-1,6-bisphosphatase deficiency, pyruvate dehydrogenase
    deficiency, thiamine deficiency (PDH, α-KG dehydrogenase and transketolase closed together), vitamin B6
    deficiency on isoniazid (the transaminase roads), alcoholic hypoglycaemia (no enzyme missing; the NADH
    flood tilts the reversible roads), biotinidase deficiency (both biotin carboxylases), arsenic poisoning.
  - *The wheel and its feeders*: propionic acidaemia, methylmalonic acidaemia, vitamin B12 deficiency,
    OTC deficiency (ammonia drains α-ketoglutarate; again no road closed), SDH-loss paraganglioma (succinate
    as oncometabolite, with fumarase and IDH as questions).
  A deficiency may list no blocked reaction; the game then says so instead of drawing barricades.
- **Debrief and progression**: completion stats, two retrieval questions per delivery, mastery stars,
  spaced “due for review” flags (1, 3, 7, 14, 30 days) in `localStorage`. Every mission is open from the
  start; the board lists them in a sensible order and the debrief suggests the next one.
- **Data-driven biochemistry**: nodes, edges, direction, cofactors, compartments, regulation and deficiencies
  live in `src/data/`, separate from rendering. `scripts/check-graph.mjs` verifies, among other things, that
  gluconeogenesis is impossible without the bypass enzymes and that G6PD deficiency cuts off 6-PGL but not R5P.

## Project layout

```
index.html                 page + import map (three@0.170.0)
serve.ps1                  zero-dependency static server
src/main.js                bootstrap, loading screen, main loop, key bindings, adaptive quality
src/graph.js               connectivity, move validation, BFS routing (runs in Node too)
src/data/pathways.js       metabolites, reactions, regions  (biochemistry only)
src/data/layout.js         world coordinates, compartments, lake  (visuals only)
src/data/deficiencies.js   disorders linked to reaction edges
src/data/missions.js       delivery + clinical missions, questions
src/world/assets.js        Poly Haven loader: models, PBR texture sets, per-submesh instancing, progress
src/world/stylized.js      pastel palette, flat materials, procedural trees / rocks / shrubs, prop flattening
src/world/materials.js     flat pastel materials for structures, roads and plazas
src/world/World.js         roads, plazas, walls; walkable-network clamp; highlight / beacon / barrier API
src/world/terrain.js       heightfield terrain with four blended scanned ground materials
src/world/grass.js         instanced meadow grass shader and flower dots
src/world/vegetation.js    meadow assembly, scanned ferns / shrubs / rocks, trees (hero + impostor)
src/world/landmarks.js     molecule statues, plaza props and buildings
src/world/molecules.js     SMILES parser, 3D force layout, ball-and-stick builder
src/world/sky.js           sky, sun, clouds, IBL, lens flare, fog
src/world/water.js         reflective lake
src/world/postfx.js        AO, depth of field, bloom, tone mapping, colour grade
src/world/Character.js     rigged character (Soldier.glb) with primitive fallback
src/world/Player.js        movement on the network
src/world/CameraRig.js     third-person camera
src/audio/sound.js         procedural sound engine
src/ui/                    HUD, minimap, modals
src/missions/              mission state machine
src/progress.js            localStorage progress + spaced review
scripts/check-graph.mjs    data validation
```

## Assets and licences

All code, layout and the biochemistry content are original. Runtime assets:

- **Poly Haven** (CC0 1.0, no attribution required): all scanned models and PBR texture sets, streamed from
  `dl.polyhaven.org` at 1k with the file index from `api.polyhaven.com`. Models: `island_tree_01/02`,
  `grass_bermuda_01`, `grass_medium_02`, `fern_02`, `shrub_03`, `wild_rooibos_bush`, `flower_gazania`,
  `boulder_01`, `namaqualand_boulder_02`, `rock_moss_set_01`, `tree_stump_01`, `gothic_statue`,
  `street_lamp_01/02`, `painted_wooden_bench`, `wooden_lantern_01`, `wooden_crate_01/02`, `wooden_barrels_01`,
  `wine_barrel_01`, `wooden_bucket_01`, `planter_box_01`, `modular_wooden_pier`, `large_iron_gate`,
  `large_castle_door`, `barrel_stove`, `stone_fire_pit`. Textures: `aerial_grass_rock`, `forest_ground_04`,
  `aerial_rocks_02`, `coast_sand_01`, `cobblestone_floor_08`, `sandy_gravel`, `old_stone_wall`,
  `mossy_stone_wall`, `castle_brick_02_red/white`, `grey_plaster_02`, `clay_roof_tiles`, `roof_slates_02`,
  `weathered_planks`, `wood_planks_dirt`.
- **three.js examples** (MIT): `Soldier.glb`, `waternormals.jpg`, lens flare sprites, `cloud.png`,
  `sprites/circle.png`.

To go further, drop in higher-resolution (2k) texture sets by changing `res` in `src/world/assets.js`, or
swap any model id in `vegetation.js` / `landmarks.js` for another Poly Haven asset.

## Design notes and deliberate choices

- Reactions with two substrates or two products (aldolase, transketolase/transaldolase, citrate synthase) are
  modelled as single edges with the partner metabolites listed as co-substrates on the sign. In the kingdom,
  glutamate dehydrogenase and the transaminases share one road (α-KG ⇌ glutamate), and the
  D/L-methylmalonyl-CoA epimerase step is folded into propionyl-CoA carboxylase. The non-oxidative
  PPP is simplified to two reversible roads (R5P ⇌ GAP, X5P ⇌ F6P) rather than modelling S7P and E4P.
- Hexokinase/G6Pase and PFK-1/FBPase-1 are drawn as separate lanes between the same plazas so one-way traffic
  in each direction is visible.
- Scanned trees are 1–2 million triangles each, so only four are placed as real geometry; the rest are
  impostors. Grass is instanced scanned tufts rather than polygon blades.
- The default graphics setting skips ambient occlusion and depth of field because both re-render the dense
  scanned scene; they are available on the high setting.
- The Stanford pathway chart was used only as a biochemical reference.

## What remains for future worlds

- Fatty Acid Factory, Urea Cycle, Amino Acid Islands, Cori Cycle Crossing, Nucleotide Harbor (gates already
  exist at propionyl-CoA, aspartate, glutamate/alanine, lactate and ribose-5-P). The electron transport
  chain is only a power station at the succinate plaza so far.
- Fructose and galactose entry points; the glycerol-3-phosphate shuttle from DHAP; serine from 3-PG.
- More disorders: hexokinase deficiency, von Gierke, McArdle, transketolase/thiamine, PDH deficiency, fluoride
  and arsenic poisoning (data hooks already exist on edges).
- Mission variety: timed deliveries, “deliver X without passing Y”, free-text enzyme recall at signs.
- Level-of-detail switching between hero trees and impostors, 2k textures on fast machines, a day/night
  cycle, weather, gamepad and touch controls, offline bundling of the assets.
