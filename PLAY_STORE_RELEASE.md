# Google Play Store Release Guide — MAHASHARYAT (`com.mahasharyat.app`)

This checklist takes **MAHASHARYAT** from this GitHub repository to a live **Google Play Store** release.

---

## 1. Pre-Configured Play Store Readiness
The repository is already configured for Google Play requirements:
- **Package ID:** `com.mahasharyat.app` (`android/app/build.gradle`)
- **Versioning:** `versionCode 2` / `versionName "1.1.0"` (increment `versionCode` for every Play Console upload)
- **SDK Targets:** `minSdkVersion 26`, `compileSdkVersion 37`, `targetSdkVersion 37`
- **Security Hardening:** `webContentsDebuggingEnabled: false`, `allowMixedContent: false` (`capacitor.config.json`)
- **R8 Release Optimization:** `minifyEnabled true`, `shrinkResources true` with preserved `@JavascriptInterface` ProGuard rules (`android/app/proguard-rules.pro`)
- **Offline Permissions:** Zero `INTERNET` permission (`android/app/src/main/AndroidManifest.xml`), only `VIBRATE` + `TTS_SERVICE` query
- **Privacy Policy URL (ready for Play Console):**  
  `https://github.com/AmolVKandekar/MAHASHARYAT/blob/main/PRIVACY_POLICY.md`

---

## 2. One-Time Upload Keystore Setup (Keep Private — Never Commit!)
Google Play App Signing uses your upload keystore to verify releases. Create it **outside** the Git repository and back it up safely (losing it requires a Play Support key reset):

```powershell
New-Item -ItemType Directory -Force -Path 'F:\AndroidTools\keystores' | Out-Null
& 'F:\AndroidTools\jdk\jdk-21.0.13.1+2\bin\keytool.exe' -genkey -v `
  -keystore 'F:\AndroidTools\keystores\mahasharyat-upload.jks' `
  -keyalg RSA -keysize 2048 -validity 10000 `
  -alias mahasharyat-upload
```

Then copy [`android/key.properties.example`](android/key.properties.example) to `android/key.properties` (automatically ignored by `.gitignore`) and enter your keystore path and passwords:

```properties
storeFile=F:/AndroidTools/keystores/mahasharyat-upload.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=mahasharyat-upload
keyPassword=YOUR_KEY_PASSWORD
```

---

## 3. Build the Signed Play Store App Bundle (`.aab`)
Run the release script from the project root:

```powershell
powershell -ExecutionPolicy Bypass -File .\build_playstore.ps1
```

This automatically:
1. Runs all 3 automated checks (`npm run check`: 100 prize sets, 300 layouts, 400 motion checks, 0/290,580 road intrusions).
2. Builds the Vite production bundle and syncs assets into Android.
3. Compiles and signs `MAHASHARYAT-playstore.aab` (upload this to Play Console) and `MAHASHARYAT-release.apk` (for direct device testing).
4. Verifies the `.aab` signature with `jarsigner`.

---

## 4. Google Play Console Setup Checklist

### App Details & Store Listing
- **App Name:** `MAHASHARYAT — Bailgada Sharyat`
- **Category:** Games → **Racing**
- **Short Description (≤ 80 chars):**  
  `Offline Maharashtra Bailgada & Ghoda-Bail Sharyat 3D racing with 100 levels!`
- **Full Description Highlights:**
  - Authentic Maharashtra **Bailgada Sharyat (बैलगाडा शर्यत)** & **Ghoda-Bail Sharyat (घोडा-बैल शर्यत)**
  - **10 Maharashtra Playgrounds** (Shirur Red-Soil Ghat, Sangli Sugarcane Valley, Satara Sahyadri, Kolhapur Jatra, Konkan Coast, Baramati Night Arena, Solapur Monsoon, Raigad Fort Plateau & more)
  - **100 Progressive Levels** across 4 seasons (Summer, Monsoon Rain, Misty Winter, Jatra Sunset)
  - **Slow-Motion 3-Angle Photo Finish Replay**, **Grand Gulal Victory Celebration**, **Podium Vehicle Trophies (Thar, Bullet, Scooty, Tractor, Coupe, Pickup)**
  - **16 Cleaned Marathi Live Commentator Dialogues**, live Marathi Dhol-Halgi-Tutari Band, **Customizable Touch Button Layout**, and **Auto HD Adaptive Resolution**
  - **100% Pure Offline** — zero ads, zero internet required, works in Airplane Mode

### Graphic Assets Required by Play Console
- **App Icon (`512×512` PNG):** Already generated at [`public/icon-512.png`](public/icon-512.png)
- **Feature Graphic (`1024×500` PNG/JPG):** Export a landscape banner combining `public/mahasharyat.jpg` crest with a crisp Shirur Red-Soil race scene
- **Phone Screenshots (16:9 landscape, min 2–8 screenshots):** Capture from `MAHASHARYAT-release.apk` on a physical Android phone (Lobby, Shirur Race, Ghoda-Bail Monsoon, Slow-Mo Photo Finish, Grand Gulal, Settings)

### Play Console Policy Declarations
- **Privacy Policy URL:** `https://github.com/AmolVKandekar/MAHASHARYAT/blob/main/PRIVACY_POLICY.md`
- **Data Safety:** Select **"No, this app does not collect or share any of the required user data types."**
- **Ads:** Select **"No, my app does not contain ads."**
- **App Access:** All functionality available without special login or credentials.
- **Content Rating (IARC):** Complete questionnaire → expected rating **Everyone / PEGI 3 / 3+**.
- **Release Track:** Upload `MAHASHARYAT-playstore.aab` to **Internal Testing** → verify on 2+ physical Android phones → **Closed Testing** (for personal accounts created after Nov 2023, Google requires 12+ opted-in testers for 14 days) → **Production**!
