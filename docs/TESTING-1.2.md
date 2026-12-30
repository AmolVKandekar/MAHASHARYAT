# MAHASHARYAT 1.2.0 test notes

## Local builds

- `MAHASHARYAT-offline.apk` is the Android debug build for testing, version code 3. It passed the Android v2 signature check. The existing Play Store bundle and release APK were left in place.
- `MAHASHARYAT-Windows.exe` is the unsigned x64 desktop build. The launcher passed its extraction and WebView2 runtime check.
- All 52 files in the production web build matched the APK and Windows package by SHA-256. All 16 Marathi WAV files were stored uncompressed in the APK so MediaPlayer can open the assets directly.

## Results

| Check | Result |
| --- | --- |
| Race paths | 100 levels, 300 layouts, 400 motion checks and 10 replay finishes passed |
| Road clearance | 581,160 samples across desktop and touch meshes, zero terrain intersections |
| Commentary | 40 simulated heats without duplicate lines, plus tests for a cancelled start, volume changes, native calls without a Web Audio context and fallback after a rejected native call |
| Browser audio | 16 clips × 4 presets rendered offline without clipping or silent output. The loudest peak was −4.6 dBFS |
| Landscape touch | Intro, commentary preview, control resizing, farm care and reload, pickup, timed jump, nitro, pause, three-angle replay, podium and return to lobby passed |
| Simulated Android race | Nine unique recording requests in one run, a clean first jump, 28.603 seconds at the finish, third place and a Scooty |
| Desktop browser | Changed throttle from W to T, verified it after a reload and drove a bull team using the new binding. Pause and resume worked |

The graphics test used headless Chrome on Intel UHD graphics with a simulated 844 × 390 touch viewport at 3× pixel density. Each run sampled about six seconds with audio disabled. These figures are specific to this laptop.

| Medium preset | Final render size | Average FPS | 95th percentile frame time |
| --- | --- | ---: | ---: |
| Lobby | 1709 × 789 | 57.5 | 19.9 ms |
| Dry race, Auto HD | 1920 × 887 | 46.6 | 29.6 ms |
| Rain, Auto HD | 1709 × 789 | 41.9 | 33.1 ms |
| Dry race, native resolution | 2532 × 1170 | 31.8 | 40.4 ms |

## Repeat the checks

Run `npm run check` from the project root. Then run `npm run build` and `npm run check:ui` with Chrome installed. The UI test uses an isolated profile, mutes the browser and saves screenshots under `tools/results/test-*`. Set `BROWSER_CHANNEL=msedge` to use Edge. The race uses a simulated Capacitor player. The Sound screen uses real Web Audio decoding.

To check all 64 offline audio renders, run `npm run dev` and open `/tools/check-voices.html` on its local server. For the performance sample, run `node tools/visual-audit.mjs --mobile` and open the printed audit URL.

## Physical Android checks still open

No Android phone or emulator was connected during these checks. Before release, verify the following on a phone.

1. Cold-start in landscape. Look for one DecoderSolution film with no media icon on either side. Skip the intro on the next launch and check that the lobby appears.
2. With the phone offline and media volume audible, open **Settings → Sound → Test commentary**. Check the playback status and listen for a clear Marathi line. Android indicates the native player. Web Audio indicates the fallback.
3. Start a race, listen through entry and launch, then pause and resume. Check that voices stop in the background and later calls play once.
4. Use **Settings → Play → Jump timing guide**. Amber warns of an obstacle in the current lane. Tap when green. Compare Auto HD and native resolution in dry and rainy races.
