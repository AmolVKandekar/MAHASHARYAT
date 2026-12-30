# MAHASHARYAT · Android release checklist

Version **1.3.0** uses package `com.mahasharyat.app`, version code **4**, minimum SDK 26 and target SDK 37. Confirm that the code is unused in the intended Play Console application before uploading. See [Google Play target API levels](https://developer.android.com/google/play/requirements/target-sdk).

## Protect the upload key

For an existing Play app, compare the upload certificate in Play Console with the SHA-256 fingerprint printed during verification. If another certificate is registered, use the existing matching upload key or follow Google's [upload key reset process](https://developer.android.com/studio/publish/app-signing). Keep an encrypted backup of the keystore and store its passwords securely, separately from the repository.

The build looks for a properties file in this order.

1. The path in `MAHASHARYAT_SIGNING_PROPERTIES`.
2. The ignored `android/key.properties` file.
3. The private Windows profile file `%USERPROFILE%\.android\mahasharyat-upload\key.properties`.

The [properties template](android/key.properties.example) lists the required entries. Use an absolute keystore path with forward slashes. New apps can use Android Studio's **Generate Signed Bundle / APK** dialog to generate an upload key. Keep keystores, signing properties and password files outside source control.

## Build on Windows

Install Node 24, Chrome, Java 21, Android SDK platform 37 and Build Tools 37.0.0. Set `JAVA_HOME` and `ANDROID_HOME` or point `ANDROID_TOOLS_DIR` at the portable SDK installation. Use the project root for all commands.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run check:release
npm.cmd run check:ui
npm.cmd run check:fps
powershell -NoProfile -ExecutionPolicy Bypass -File .\build_playstore.ps1 -UseExistingBuild
powershell -NoProfile -ExecutionPolicy Bypass -File .\build_desktop.ps1 -UseExistingBuild
Push-Location android
.\gradlew.bat :app:testDebugUnitTest :app:lintRelease :app:assembleDebugAndroidTest --max-workers=2
Pop-Location
```

The Play script runs simulation checks, syncs Capacitor assets, builds with R8 and checks the bundle and APK signatures. Without a configured key, `-AllowUnsigned` writes test-only builds under `tools/results/unsigned`. Only the signed release outputs belong in the release folder.

For deeper verification, download Google's [bundletool](https://developer.android.com/tools/bundletool) from the [1.18.3 release](https://github.com/google/bundletool/releases/tag/1.18.3) into the ignored `tools/build-cache` folder. Run the verifier after building both platforms.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\verify-release.ps1
```

The verifier checks package metadata, permissions, signatures and alignment, validates the AAB, generates a disposable universal test APK and compares the embedded game files against `dist` by SHA-256. The generated test APK remains in `tools/results`.

| Output | Intended use |
| --- | --- |
| `MAHASHARYAT-playstore.aab` | Upload to the Play Console testing track |
| `MAHASHARYAT-release.apk` | Direct installation on an Android test device |
| `MAHASHARYAT-Windows.exe` | Windows x64 with WebView2 |
| `MAHASHARYAT-offline.apk` | Separate debug build from `build_apk.ps1` |

## Check on a phone

Run `android\gradlew.bat -p android :app:connectedDebugAndroidTest` on a dedicated test device with no existing install or valuable saves. The device test opens and prepares all 16 WAVs using Android MediaPlayer. Test the signed APK and the Play-delivered version separately using compatible signing identities. An existing debug installation may have a different certificate. Removing an installation can erase its local game progress.

- Launch in airplane mode. Check the studio film, skip, lobby, **Settings → Sound → Test Commentary** and commentary in a live race. Check both speaker and headphone playback.
- Check vibration, landscape cutouts, the Android Back action, background/resume, control placement and loading a saved career.
- Check a timed jump, nitro, replay, prizes and a five-team race. Compare the live FPS counter on levels 1, 19 and 28 after an extended session.
- Validate the build from the test track and inspect the Play pre-launch report before rollout.

## Store listing

Suggested title **MAHASHARYAT – Bailgada Sharyat**. Category **Games / Racing**.

> Race bullock carts and horse-bull teams across 100 offline Maharashtra levels.

The game has 10 grounds, four seasons, a farm, custom controls, 16 Marathi recordings, five-jodi events, slow-motion replays and virtual vehicle trophies. The prizes are in-game collectibles with no cash value.

- [512 × 512 icon](store-assets/playstore-icon-512.png), [1024 × 500 feature graphic](store-assets/feature-graphic-1024x500.png) and [landscape screenshots](store-assets/screenshots/).
- [Public privacy policy](https://github.com/AmolVKandekar/MAHASHARYAT/blob/main/PRIVACY_POLICY.md).
- Confirm rights to the recordings, artwork, studio intro and all listing materials before distribution. Review the final app's data safety, ads, content rating, target audience and access declarations in Play Console.
- Start with internal testing. Check [Google's testing requirements for new personal accounts](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) for any required closed test before applying for production.
