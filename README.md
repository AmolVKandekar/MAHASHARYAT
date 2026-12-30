<p align="center">
  <img src="public/mahasharyat-logo.png" alt="MAHASHARYAT" width="240" />
</p>

# MAHASHARYAT · Bailgada & Ghoda-Bail Sharyat

**DecoderSolution · Owned and developed by Amol V Kandekar**

[![Build and verify](https://github.com/AmolVKandekar/MAHASHARYAT/actions/workflows/ci.yml/badge.svg)](https://github.com/AmolVKandekar/MAHASHARYAT/actions/workflows/ci.yml)
[Published downloads](https://github.com/AmolVKandekar/MAHASHARYAT/releases/latest) · [Play Store checklist](PLAY_STORE_RELEASE.md) · [Privacy](PRIVACY_POLICY.md) · [Test results](docs/TESTING-1.3.md)

Race a Khillar bull team or a Marwari horse and bull across ten Maharashtra grounds, from Shirur's red soil to the Raigad fort plateau. The offline game includes 100 career levels, a farm, four seasons, Marathi commentary and three-camera photo finishes. Android, Windows and web share one Three.js game and Blender asset library.

![Shirur race](store-assets/screenshots/03-race-shirur.png)

## Version 1.3.0

- Look for **5 JODI** on levels 5, 10, 19, 28, 37, 46, 55, 64, 73, 82, 91 and 100. Four rival teams compete with you. The other races have two or three rivals.
- Cheering spectators and Marathi tea, sugarcane juice, vada pav and flower stalls line the course.
- **Settings → Graphics → Smooth 60** adapts render resolution to target 60 FPS. Use **Show Live FPS Counter** to check your device. Frame rates vary by hardware and course. **High** prioritizes detail.
- **Settings → Sound → Test Commentary** checks playback. Android plays the 16 bundled WAV files through a native channel with a Web Audio fallback.
- Career and gear test switches are available only during development. Packaged builds enforce the normal level and equipment unlocks.

## Run and test

Use Node.js 24, npm and a WebGL 2 browser. The browser checks use installed Chrome with a temporary profile and muted speaker output.

```sh
npm ci
npm run dev
```

Run the following from a second terminal for a production build and regression tests.

```sh
npm run build
npm run check
npm run check:release
npm run check:ui
npm run check:fps
```

The simulation tests cover motion, unlocks, prizes, commentary, road clearance and replays. The release suite checks the packaged files, store graphics and 64 voice renders. The UI suite drives a full race and a five-jodi rain race. Run frame measurements separately from other workloads. Captures and timing logs stay under `tools/results`.

## Install and rebuild

- **Windows x64** uses the installed WebView2 Runtime. Run `MAHASHARYAT-Windows.exe`. The launcher extracts the embedded game and saves your profile locally.
- **Android 8 or newer** supports the signed `MAHASHARYAT-release.apk` for device testing. The Google Play upload file is `MAHASHARYAT-playstore.aab`. The separate `MAHASHARYAT-offline.apk` is a development build.
- Follow the [release guide](PLAY_STORE_RELEASE.md) for Java, Android SDK, signing, desktop packaging and bundle verification. Never commit credentials, keys or generated installers.
- The [published downloads](https://github.com/AmolVKandekar/MAHASHARYAT/releases/latest) can be older than the source in `main`. Check the release tag before installing.
- The supplied crest is in `tools/source/mahasharyat.jpg`. The transparent game logo is in `public/mahasharyat-logo.png`. Rebuild the platform icons using `npm install --prefix tools/build-cache/launcher --no-save sharp@0.34.3` and `node tools/windows-icon.mjs`. The lightweight racing meshes are generated in Blender with `blender/build_distance_models.py`.

The unmodified dialogue masters are in `tools/voice-originals`. Run `python tools/clean-voices.py` with NumPy, SciPy and SoundFile installed to recreate the 24 kHz mono WAV assets. Open `/tools/check-voices.html` on the Vite development server to check the 64 voice and preset combinations silently.

## Race controls and prizes

- Open **Team close-up** from the lobby to inspect the Khillar, Marwari, rider, reins and spectators. Drag to orbit and pinch or scroll to zoom.
- Open **Settings → Vehicle & Controls → Adjust buttons**. Drag a control or use the arrow keys. The size slider applies to the selected control. Left and right move together so slide steering stays continuous. Use **Save** to keep the layout on this device. **Reset** restores the default positions and individual sizes after you save.
- The lobby and countdown show three podium prizes for the selected level. On Level 1, first earns a Thar, second a Bullet and third a Scooty. Tap **My collection** to see your in-game trophies. Each place on a level counts once. Previous career bests count too. Resetting career progress clears the collection.
- Commentary draws randomly from unused lines for the event and race mode. The history resets at the next race. The existing band plays at the finish. An optional cleared recording can be bundled at `src/audio/finish/nashik-dhol.mp3` or `src/audio/finish/nashik-dhol.wav` before rebuilding. This build includes no separate Nashik dhol recording.
- The finish replay uses the last 2.1 seconds of the race at one-third speed. Three angles lead into a 1.35-second photo finish showing your place and time. **Skip** advances to gulal, then the results. Turn the replay off in **Settings → Camera & Play**.

### Local checks

Run `npm run check` (runs `tools/check-podium.mjs`, `tools/check-racing.mjs`, and `tools/road-clearance.mjs --strict`) from the project root. For silent in-game captures, run `node tools/visual-audit.mjs --validate` or `node tools/visual-audit.mjs --replays` and open the printed local audit URL. These checks use isolated saves. Frame rates depend on the device, viewport and graphics settings.

### Google Play Store Release Bundle (`.aab`)

See [`PLAY_STORE_RELEASE.md`](PLAY_STORE_RELEASE.md) to configure `android/key.properties` with your upload keystore and build a signed Play Store App Bundle (`MAHASHARYAT-playstore.aab`) via:

```powershell
powershell -ExecutionPolicy Bypass -File .\build_playstore.ps1
```

## Core Features

- **360° Interactive Home Lobby**: Live hero showcase of your equipped Bulls / Horse, Chhakda Cart & Realistic Jockey in front of the Start Gate (`Phata`), live animated Marathi Band, and cheering village crowd.
- **Proper Rider Profile (`👤 PROFILE`)**: Edit Rider Name, Bull/Horse Pair Name, Village/District, and Emblem; track lifetime Wins (`गुलाल`), Win Rate, Top Speed, Clean Hurdles, Nitro Surges, and 8 unlockable Maharashtra Sharyat Medals.
- **Proper Inventory & Garage (`🎒 INVENTORY`)**: 6 equipable categories with rarity tiers (`Common`, `Rare`, `Epic`, `Legendary`) that live-update your 3D models & racing stats:
  - **Bulls** unlocked at Levels `1`, `10` (Pandharpuri Khillar), `25` (Bakasur Champion), `45` (Mathur Toofan), `70` (Sundar Kesari), `90` (Hind Kesari Samrat).
  - **Horses** unlocked at Levels `1`, `15` (Sindhi Black Storm), `30` (Nukra Snow Royal), `55` (Kathiawari Golden), `80` (Deccan Chetak), `95` (Maharaja Ashwa).
  - **Chhakda Carts**, **Bull/Horse Accessories** (Shendur Horn Paint, Brass Ghungharmal, Velvet Jhul, Silk Lagam, Gold Horn Caps, Gulal Regalia), **Jockey Phetas**, and **Nitro & Jump Kits**.
- **Missions & Milestone Rewards (`📋 MISSIONS`)**: 12 progressive missions rewarding Sharyat Coins & unlockable gear.
- **Challenging 100-Level Progression + 4 Seasons + Track Hazards**:
  - Strictly harder every single level (`Lv 1` → `Lv 100`), rotating across **Summer (उन्हाळा)**, **Monsoon Rainy (पावसाळा)**, **Misty Winter (हिवाळा)**, and **Jatra Sunset (जत्रा संध्याकाळ)**.
  - **Curvy Roads, Short Knockout Runs (every 5th level), Road Holes (`खड्डे`), Track Stones (`दगड`), Timber Logs & Hay Bales**.
- **Timed Nitro (`N` / `Shift`) & `Caps Lock` Jump**:
  - Press **`Caps Lock`** to leap realistically over road holes, stones, and hurdles (`+18% Nitro` charge on clean jump!).
  - Press **`N` or `Shift`** to ignite **Timed Nitro Overdrive** (`3.5s–5.8s` fiery trail, speed burst & Banjo/Tutari overdrive!).
- **16 recorded Marathi dialogues** with four tone settings. Clear Voice balances the recording, Maidan PA emphasizes the midrange, Jatra Warm adds bass and Natural uses the cleaned recording directly.
  - **Live Broadcast Chyron (`● LIVE`)** with real-time 5-band Web Audio FFT spectrum equalizer bars dancing to the commentator's voice, smart mode-aware selection (horse dialogues play in Ghoda-Bail mode!), non-overlapping pacing, and automatic band ducking.
  - Sample-accurate 110ms lookahead Web Audio **Dhol, Halgi, Solapuri Sambal, Tasha, Zanj, Folk Banjo & Curved Tutari Horn**, mastered through a `DynamicsCompressorNode`.

## Controls

- **Desktop**: `W`/`↑` Sprint • `A`/`D` Steer • `Space` Haak Boost • `N`/`Shift` **Timed NITRO** • `Caps Lock` **JUMP** • `V` **Cycle Voice Style** • `H` **Fire Live Hype Dialogue** • `C` Switch Camera • `R` Restart • `M` Bailgada / Ghoda-Bail
- The older `Launch_Desktop_App.bat` opens the browser version with its existing saves.
- **Android / Touch**: Upper top bar auto-hides during racing for full-screen immersion • Left Thumb slide-capable `◀` / `▶` steering pad + compact `⚡` Auto-Run & `🛑` Brake pills • Right Thumb compact circular **`🦘 J`** (Jump), **`🔥 N`** (Timed Nitro with live charge ring), and **`🐎 B`** (Haak Boost) buttons (multi-touch + haptic vibration!)

## Android development build

For a debug APK, run `powershell -ExecutionPolicy Bypass -File .\build_apk.ps1`. To use Android Studio, run `npm run android:sync` followed by `npm run android:open`.
