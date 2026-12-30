# MAHASHARYAT 1.3.0

## Racing

- The player and four AI teams line up at levels **5, 10, 19, 28, 37, 46, 55, 64, 73, 82, 91 and 100**. These races cover all ten grounds. Other levels keep the usual three or four teams.
- The level picker and race card show **5 JODI**. Purple marks Raiba - Shera. The extra team participates in positioning, collision handling, the three-camera replay and the final standings. The top three positions still award the prizes.
- Tea, sugarcane juice, vada pav and flower sellers have Marathi signs. At standard length each five-jodi course had all four shop types, with 22–38 shops and 46–98 groups of six spectators along the course. This count excludes the band, sellers and spectators in the stands.
- The default **Settings → Graphics → Smooth 60** preset keeps the player's detailed models. It uses lighter rival models, simpler lighting, shared geometry, fewer distant animations and a moving sky with a cached cloud texture. Auto HD adjusts the 3D render size while leaving text, controls and the intro at display resolution. Existing saved graphics choices can be changed in Settings.

## Performance measurements

Chrome ran the production build on this Windows laptop using Intel UHD graphics. The touch viewport was 844 × 390 at 3× device scale and the desktop viewport was 1280 × 720 at 1×. Each run used an isolated profile, Smooth 60 and the live mixer with speaker output muted. The test sampled ten seconds of active racing after the countdown, verified the number of rival markers and checked that the race clock advanced.

**Normal** measures animation callbacks with the browser's usual refresh limit. The 95th percentile, longest interval and number of frames over 25 ms use this run. **Uncapped** measures a second run with Chrome's render limit and GPU VSync disabled to estimate headroom. These are browser timings. An Android phone was unavailable. Display refresh, WebView, thermal conditions and GPU speed will affect actual results.

| Level and scene | Teams | Normal FPS | 95th percentile (ms) | Frames over 25 ms | Longest (ms) | Final 3D size (normal) | Uncapped FPS |
| --- | ---: | ---: | ---: | ---: | ---: | --- | ---: |
| 1 · dry, touch | 3 | 59.35 | 16.8 | 6 | 50.0 | 1218 × 562 | 70.09 |
| 29 · rain, touch | 4 | 59.75 | 16.8 | 3 | 33.4 | 1120 × 517 | 66.64 |
| 19 · rain, touch | 5 | 59.55 | 16.9 | 5 | 33.5 | 1218 × 562 | 62.08 |
| 28 · night, touch | 5 | 59.15 | 16.9 | 9 | 33.6 | 1408 × 650 | 65.24 |
| 10 · fort in rain, desktop | 5 | 57.05 | 17 | 22 | 83.2 | 993 × 558 | 39.89 |

A separate 20-second run of the same desktop fort build averaged 58.60 FPS. Its 95th percentile was 16.9 ms and 20 of 1,172 frame intervals exceeded 25 ms. In the uncapped suite the fort fell to 39.89 FPS. Repeating just that race uncapped averaged 55.18 FPS with a 41.4 ms 95th percentile. The cause of that variation is unconfirmed. These timings show that missed frames remain a problem, especially in the desktop fort scene. The measured runs do not establish a locked 60 FPS.

The final benchmark captures and JSON timings are in `tools/results/fps-Qof8mk` (normal), `tools/results/fps-Fb5qFe` (uncapped), `tools/results/fps-okXvUX` (20-second desktop) and `tools/results/fps-DqdhXc` (uncapped repeat). These output directories are local to the test machine.

## Verification

- The simulation suite checked all 100 levels, 300 layouts, 400 motion checks, the 12 five-team grids and replays, photo-finish alignment, 300 prizes and 40 simulated commentary heats without repeated lines.
- The road audit checked 483,000 locations on each of the two terrain resolutions, including the two outer five-team lanes. It found no intersections above the 1 cm tolerance.
- At the default course length, inspection of the 12 five-team scenes found shop centres 5.58 m outside the track and cheering group centres at least 2.40 m outside.
- Touch emulation covered the company intro, Web Audio, saved controls and farm care, arrival, jumping, nitro, pause, slow motion and the results screen. The first race made ten unique calls to a simulated Android commentary plugin. The second race reached the level 19 photo finish in the rain and displayed all five results and the lobby button.
- The debug APK uses version code 4 and passed Android v2 signature verification. The x64 Windows launcher is unsigned and uses WebView2. All 58 files in the production bundle matched the Android and Windows package contents by SHA-256. The APK stores all 16 commentary WAVs uncompressed. No release bundle was uploaded.

## Repeat locally

Run the commands sequentially from the project directory, with Chrome installed. Keep other builds and games idle during frame measurements.

```powershell
npm.cmd run build
npm.cmd run check
npm.cmd run check:ui
npm.cmd run check:fps
npm.cmd run check:fps -- --uncapped
```

The browser tests save captures and timings under `tools/results`. To measure an Android device, use **Settings → Graphics → Smooth 60**, enable **Show Live FPS Counter** and drive a dry race, level 19 in rain and level 28 at night. Compare FPS and render dimensions at launch, after warm-up and approaching the finish.
