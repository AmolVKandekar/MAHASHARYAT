<p align="center">
  <img src="public/mahasharyat-logo.png" alt="MAHASHARYAT Crest" width="240" />
</p>

# MAHASHARYAT — Bailgada & Ghoda-Bail Sharyat • 10 Playgrounds • 100 Levels

**A DecoderSolution Production · Owned & Developed by Amol V Kandekar**

[![CI — Build & Verify](https://github.com/AmolVKandekar/MAHASHARYAT/actions/workflows/ci.yml/badge.svg)](https://github.com/AmolVKandekar/MAHASHARYAT/actions/workflows/ci.yml)

An interactive **Three.js + Blender 5.3** pure-offline Maharashtra racing game for **Android**, **Windows**, and **Web**, featuring a **360° Interactive Home Lobby**, **Team Close-Up Viewer**, **10 distinct playgrounds (१० शर्यत मैदाने)**, **100 progressive levels**, **4 Maharashtra Seasons**, **Slow-Motion 3-Angle Photo Finish Replays**, **Podium Vehicle Trophies**, **Customizable Touch Button Layout**, **Timed Nitro**, **`Caps Lock` Jumping**, **Auto HD Adaptive Resolution**, **16 Cleaned Marathi Commentator Voices**, and a synthesized **Marathi Dhol-Halgi-Tutari Band**.

- **Downloads (Android APK & Windows EXE):** [Latest GitHub Release (`v1.1.0`)](https://github.com/AmolVKandekar/MAHASHARYAT/releases/latest)
- **Google Play Store Release Checklist:** [`PLAY_STORE_RELEASE.md`](PLAY_STORE_RELEASE.md)
- **Privacy Policy (Play Store Ready):** [`PRIVACY_POLICY.md`](PRIVACY_POLICY.md)

## Play offline

- On 64-bit Windows, open **MAHASHARYAT-Windows.exe**. It uses the installed Microsoft Edge WebView2 Runtime. The EXE contains the game, voices and 3D models. It keeps its local career in the Windows user profile separately from browser and Android saves.
- On Android, install **MAHASHARYAT-offline.apk**. In **Settings → Graphics**, Auto HD adapts the rendering resolution during a race. Select Native for the full panel resolution or 1× for lower GPU load. Medium uses soft ground shadows on mobile. High enables moving sun shadows.
- In **Settings → Sound**, Clear Voice is the default on a fresh profile. Set Crowd volume to zero to silence cheers and whistles independently of the commentary. Recorded voices only disables computer-generated speech.
- The supplied crest appears on both apps and the loading screen. `public/mahasharyat.jpg` is the source. The platform icon files are checked in. To repackage them after changing the crest, run `npm install --prefix tools/build-cache/launcher --no-save sharp@0.34.3` and `node tools/windows-icon.mjs`.

### Rebuilding both app packages

Use `powershell -ExecutionPolicy Bypass -File .\build_apk.ps1` and then `powershell -ExecutionPolicy Bypass -File .\build_desktop.ps1 -UseExistingBuild` to package identical web files. A standalone desktop rebuild works without the switch. The Windows build fetches the pinned Microsoft WebView2 SDK from NuGet on first use.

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

## Pure Offline Android App (`MAHASHARYAT-offline.apk`)

1. **Direct Offline Install on Any Android Phone (Zero Internet Needed!)**:
   - Transfer `MAHASHARYAT-offline.apk` to your Android phone (USB cable, Bluetooth, Nearby Share, or file transfer) and tap it to install (enable *"Install unknown apps"* if prompted).
   - Works **100% offline** (even in Airplane Mode) — zero `INTERNET` permission in `AndroidManifest.xml`, all 19 `.glb` models bundled inside the APK, synthesized live Marathi Band audio, and native on-device Android Marathi/Hindi Text-to-Speech (`window.AndroidTTS`).
2. **Rebuild the Offline APK Anytime**:
   - Run the one-command build script (uses the portable JDK 21 + Android SDK on `F:\AndroidTools\`):
     ```powershell
     powershell -ExecutionPolicy Bypass -File .\build_apk.ps1
     ```
   - Or sync assets manually (`npm run android:sync`) and open `android/` in Android Studio (`npm run android:open`).
