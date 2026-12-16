# MAHASHARYAT | Visual realism and smooth racing

**16 December 2026 · Project plan · Desktop, web and offline Android**

Start with **Shirur Red-Soil Ghat**. Keep the dusty red track, bright phetas, Khillar teams, bamboo rails and village spectators. In the chase view the player should see the next obstacle through a soft trail of dust. In the lobby the same team should look convincing up close, from the curve of the horns down to the weight on the hooves.

Use one Three.js game, one Blender asset pipeline and one set of race rules. Prove the improvements on Shirur, then test Solapur in rain and Baramati at night before rolling them out to the other seven grounds.

[Inspect the captured scenes and graphics comparisons](visual-review.html) · [Read the terrain results](../tools/results/road-clearance.txt)

## What the game does today

Two short passes on this laptop used Intel UHD Graphics, the in-app browser and the Vite development build. The desktop viewport was 1280 × 720, rendered at 1600 × 900 with the default High settings. The tests disabled audio, profile writes and service worker caching. Each moving case sampled the opening seconds at full throttle. AI and weather can vary. These numbers describe this test setup only.

| Race | Average FPS, runs A / B | 95th percentile frame time, A / B | What stands out |
|---|---:|---:|---|
| Shirur · Level 1 · Bailgada | 22.0 / 16.8 | 58.3 / 73.7 ms | Repeated spherical dust covers the wheels. Grass and earth cut across the road. |
| Solapur · Level 29 · Ghoda-Bail | 20.6 / 15.7 | 59.3 / 74.6 ms | Dark mud, holes and puddles blend together. |
| Baramati · Level 28 · Bailgada | 18.7 / 20.7 | 74.2 / 67.7 ms | Floodlight cones stand out more than the road and hazards. |

The 95th percentile, or p95, is the time within which 95% of frames arrived. Lower is smoother. Most samples ran about six seconds. Run A's night sample covered only 2.9 seconds after startup. The 844 × 390 test checked layout and the touch rendering path on the laptop. **Physical Android performance remains unmeasured.**

The same starting grid varied from 20.7 to 31.0 FPS across control runs. Disabling shadows reached 39.7 FPS in one test. Hiding 32 distant crowd groups cut submissions from 3,396 to 1,828 per frame but yielded 27.4 versus 27.5 FPS in the paired test. Prioritize a cheaper shadow system and verify it in motion. Keep the crowds. The data cannot support a fixed FPS gain from any one switch.

The road check sampled 290,580 points on each mesh across 100 levels. Terrain rose more than 1 cm above the road at **7,040 points across 87 desktop levels** and **37,572 points across all 100 touch levels**. The centerline was clear on desktop and affected on 33 touch levels. Independent raycasts matched the counts for Level 1 on desktop and Levels 28 and 29 on the touch mesh. The worst sampled overlap on Level 28 with the touch mesh was about 1.02 m. These counts describe geometric overlap. The visible impact depends on the camera and the lane.

## Performance targets

These are proposed release criteria. Measure at the device's actual refresh rate, with foreground gameplay and loading transitions reported separately.

| Profile | Starting settings to test | Pass criteria for a sustained race |
|---|---|---|
| Balanced · this laptop and midrange Android | 1.0× resolution cap, 1024² nearby shadows, simplified distant scenery | 30 FPS target, average ≥29, p95 ≤38 ms, fewer than 1% of frames over 50 ms |
| Performance · lower-end Android | 0.75–1.0×, soft ground contacts, fewer distant details and effects | Same 30 FPS criteria, clear lanes and controls |
| High · capable desktop and phones | Up to 1.25×, detailed team, nearby shadows and richer surfaces | 60 FPS target, average ≥58, p95 ≤20 ms, fewer than 1% of frames over 33.3 ms |

Keep manual presets. Change the default only after three repeat runs and a 15-minute sustained test on each target device. A stable 30 FPS is the first milestone. Offer 60 FPS where the device passes.

## Work in order

### 1 · Protect the race and fix the road

- **Separate visual and gameplay randomness.** In `src/tracks/PlaygroundBuilder.js`, the same sequence drives grass, trees and hazards. On Level 1, High placed the first log at −1.6 m and Low at +4.6 m. Freeze the preferred existing layout as a reference. Seed hazards independently by course and level, including separate randomness for decorative stone rotations.
- **Keep terrain below the racing surface.** The 160- and 116-segment terrain grids interpolate over a raised berm. Cut a corridor under the road, stitch a narrow shoulder strip to the road edge and sample that surface for nearby posts and people. Preserve track slope, collision distances and lane width. Avoid increasing terrain density across the whole valley.
- **Preserve a live race.** In `src/main.js`, a graphics change can rebuild the world and recreate racers. Update visual settings in place or defer structural changes to the next start. Never reset time, rivals, stamina, jump, nitro, positions or resolved hazards.
- **Measure honest time.** The existing badge counts the simulation delta capped at 50 ms. Measure actual frame intervals separately. Test a bounded fixed simulation step with interpolation for frame stalls, reset elapsed debt on resume and compare steering, jumps and finish times at 30 and 60 FPS.

**Pass when** the road check reports zero intrusions above 1 cm at sampled points, hazard layouts match across presets for all 100 levels, and changing quality mid-race preserves progress. Check inside and outside bends visually, especially Level 28. The automated test samples five lateral positions and cannot cover every pixel.

### 2 · Make room for better art on Shirur

- **Shadows first.** Test a smaller, stable sun-shadow area around the player against the current 230 m span. Keep the team, nearby rivals and obstacles as casters. Add inexpensive soft contact shadows under hooves and wheels on all profiles, fading during jumps. Compare shadow cost and ground contact in the same moving shot.
- **Reduce work in the distance.** Group scenery into track sections. Start with animated spectators inside 30 m, simplified groups to 100 m and low-cost silhouettes farther away. Use camera distance with a margin to avoid flicker. Batch repeated flags, mandaps and crowd materials. Retain existing instancing for grass and rails. Test orbit, side and reverse views as well as chase.
- **Keep frame times even.** Update changing HUD text at 10 Hz, leave camera and steering on the simulation/render loop, skip idle particle work, reuse temporary vectors and stop full-rate rendering while paused. Check resource cleanup across map changes before introducing texture caches.
- **Tune by measurement.** Profile CPU and GPU separately. If pixel cost dominates, try lowering the resolution cap in small steps after sustained slow frames, with a longer recovery window. Keep the HUD at native resolution. Never trigger a world rebuild for adaptive quality.

**Pass when** Shirur meets the Balanced target in a moving race with a full grid. Record p95, slow frames, draw calls and the same camera views before and after each change. Restore any change that harms readability without a repeatable benefit.

### 3 · Build one convincing team

1. **Model the silhouettes.** In `blender/generate_assets.py` and the existing Blender scenes, refine the Khillar shoulder hump, dewlap, muzzle and tapered legs. Give the Marwari a distinct neck, curved ears and a separate gait. Shape the jockey's hands around the reins, bend the knees over the axle and align the yoke under load. Check the lobby, side view and rear chase camera before adding small details.
2. **Give materials different responses to light.** All 13 GLBs currently have zero embedded textures. Start with a shared 1K texture atlas, baked ambient occlusion, surface normals and roughness for short coat, leather, woven jhul, worn teak, metal rim and brass. Keep the inventory tint masks and named pivots intact. Test one detailed player team and cheaper rival versions before increasing texture sizes.
3. **Connect motion to the ground.** In `src/entities/SharyatRacer.js`, replace rigid leg swings with jointed knee and hock motion, planted hoof intervals, weight transfer and separate takeoff and landing poses. Drive stride and wheel rotation by distance. Keep reins attached, damp cart bounce and let the rider absorb impacts. For skinned models, update `src/assets/AssetManager.js` to clone skeletons independently and test the existing gear and gulal tints.

**Pass when** both modes hold hoof and wheel contact on slopes, no rein or harness detaches during a jump, and the rider, team colors and road remain readable at phone size. No sustained performance regression outside the chosen budget.

### 4 · Finish the track, weather and atmosphere

- **Dust and gulal.** Replace the obvious rows of solid shapes in `src/effects/ParticleSystem.js` with pooled, soft-edged textured particles. Emit from wheel contact and hoof strikes. Vary size, wind and fade. Cap transparent screen coverage, keep the center clear and make the particle switch govern rain updates and special effects too.
- **Earth and weather.** In `src/assets/ProceduralTextures.js` and `PlaygroundBuilder.js`, break up the roughly 15 m dirt repeat with broad color variation, fine gravel, irregular ruts and painted shoulder transitions. Give wet soil varying roughness. Conform shallow puddles to the road pitch and distinguish them from recessed potholes by rim shape, depth and contrast.
- **Light and place.** Balance summer whites, cool monsoon fill and sunset saturation. Light the driving line at Baramati with baked pools and limited nearby lights. Vary tree outlines, spectator poses and fabric, preserving saffron flags, the mandap and local landmarks. Keep the next hazard identifiable against the road in each season.
- **Framing.** In `src/main.js` and `src/style.css`, keep chase movement stable through jumps and boosts. Check the lobby hint against Start at 1280 × 720. Keep the racing HUD clear of the vanishing point and touch controls clear of the lane.

**Pass when** the same capture angles show distinct dry dust, splash and powder, a visible player team and unambiguous hazards in summer, rain, winter and sunset. Require the Balanced target in Solapur rain and Baramati night before extending the changes.

### 5 · Roll out and release from the same project

| Check | Evidence required |
|---|---|
| Gameplay | Check all 100 course layouts automatically. Drive all 10 grounds and both modes. Include Levels 1, 21, 28, 29 and 100, a short knockout, preset switches, restart, pause, jumps, nitro, finish and gulal. Compare saved inventory, missions and progression. |
| Performance | On this laptop and physical lower- and midrange Android devices, run three complete races per stress case. Alternate old and new builds. Record browser or WebView version, device, resolution, power mode, actual frame intervals, p95 and stalls. Repeat after 15 minutes. Compare the first and last minute. |
| Stability | Measure first load and first boost separately. Switch maps 20 times. Track geometry, texture, shader and memory counts after warmup. Investigate persistent growth, shader stutters, missing assets or a lost graphics context. Verify focus loss and resume. |
| Packaging | Generate approved assets once, build the web game, sync Capacitor and rebuild the APK with `build_apk.ps1`. Compare JS, CSS and model hashes in `dist`, Android assets and the APK. Version the service worker cache for changed assets. Check a clean offline launch, an update with an existing profile and the desktop launcher. |

The existing desktop and APK bundles already differ in the base progress-bar position (92 px and 76 px). Check both outputs from the same revision. Keep the old presets and models available for rollback until the checks pass.

## Repeat the audit

Run from the project root. No additional packages are needed with the current dependencies.

1. Run `node tools/visual-audit.mjs` and open [the local audit](http://127.0.0.1:5186/audit) in a foreground browser. Let all nine cases finish. Stop the server with Ctrl+C.
2. Run `node tools/visual-audit.mjs --compare` and reload that address. The 12 cases isolate settings, repeat the control and retest three races. Keep the window foregrounded. Stop the server when finished.
3. Run `node tools/road-clearance.mjs --strict`. It currently exits with status 1 because terrain overlaps the road. It samples the default course lengths at five offsets on both meshes. Extend the test if the road cross-section or terrain topology changes.

Each browser run writes a new folder under `tools/results`. JSON frame rows contain the elapsed milliseconds, draw calls and triangles including shadows. JPEGs capture the 3D canvas after sampling, without HUD overlays. The original [scene run](../tools/results/run-TOyzne/) and [comparison run](../tools/results/run-N58NF2/) are the baseline. The first run used a shorter effective measurement window when startup was slow. The current tool times the full sample after warmup. It operates on an in-memory Vite transform and leaves normal gameplay untouched.
