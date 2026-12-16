param(
  [switch]$UseExistingBuild,
  [switch]$AllowUnsigned
)
$ErrorActionPreference = 'Stop'

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$AndroidTools = if ($env:ANDROID_TOOLS_DIR) { $env:ANDROID_TOOLS_DIR } else { 'F:\AndroidTools' }

if (-not $env:JAVA_HOME -and (Test-Path "$AndroidTools\jdk\jdk-21.0.13.1+2")) {
  $env:JAVA_HOME = "$AndroidTools\jdk\jdk-21.0.13.1+2"
}
if (-not $env:ANDROID_HOME -and (Test-Path "$AndroidTools\sdk")) {
  $env:ANDROID_HOME = "$AndroidTools\sdk"
  $env:ANDROID_SDK_ROOT = "$AndroidTools\sdk"
}
if (-not $env:GRADLE_USER_HOME -and (Test-Path $AndroidTools)) {
  $env:GRADLE_USER_HOME = "$AndroidTools\gradle-home"
  $env:TEMP = "$AndroidTools\temp"
  $env:TMP = "$AndroidTools\temp"
  New-Item -ItemType Directory -Force -Path $env:GRADLE_USER_HOME, $env:TEMP | Out-Null
}
if ($env:JAVA_HOME) { $env:PATH = "$env:JAVA_HOME\bin;$env:PATH" }
if ($env:ANDROID_HOME) { $env:PATH = "$env:ANDROID_HOME\platform-tools;$env:PATH" }

$KeyProps = Join-Path $ProjectRoot 'android\key.properties'
if (-not (Test-Path $KeyProps) -and -not $AllowUnsigned) {
  throw @"
Missing android\key.properties!
Google Play requires a signed release Android App Bundle (.aab).
1. Copy android\key.properties.example to android\key.properties
2. Generate your upload keystore (see PLAY_STORE_RELEASE.md) and update android\key.properties
3. Re-run: powershell -ExecutionPolicy Bypass -File .\build_playstore.ps1
(Or pass -AllowUnsigned to run a local R8/bundle verification build.)
"@
}

Set-Location $ProjectRoot
Write-Host "=== [1/4] Running automated gameplay, podium & road-clearance checks ===" -ForegroundColor Cyan
npm run check
if ($LASTEXITCODE -ne 0) { throw "Pre-release checks failed with exit code $LASTEXITCODE" }

Write-Host "`n=== [2/4] Building Web Bundle & Syncing Pure Offline Assets to Android ===" -ForegroundColor Cyan
if ($UseExistingBuild) {
  npx cap sync android
} else {
  npm run android:sync
}
if ($LASTEXITCODE -ne 0) { throw "Capacitor sync failed with exit code $LASTEXITCODE" }

Write-Host "`n=== [3/4] Compiling Play Store Release App Bundle (.aab) & Release APK ===" -ForegroundColor Cyan
Set-Location "$ProjectRoot\android"
& .\gradlew.bat bundleRelease assembleRelease --no-daemon
if ($LASTEXITCODE -ne 0) { throw "Gradle release build failed with exit code $LASTEXITCODE" }

Write-Host "`n=== [4/4] Exporting Play Store Artifacts ===" -ForegroundColor Cyan
$BuiltAab = "$ProjectRoot\android\app\build\outputs\bundle\release\app-release.aab"
$OutAab = "$ProjectRoot\MAHASHARYAT-playstore.aab"
Copy-Item -Force $BuiltAab $OutAab

$SignedApk = "$ProjectRoot\android\app\build\outputs\apk\release\app-release.apk"
$UnsignedApk = "$ProjectRoot\android\app\build\outputs\apk\release\app-release-unsigned.apk"
$BuiltApk = if (Test-Path $SignedApk) { $SignedApk } else { $UnsignedApk }
$OutApk = "$ProjectRoot\MAHASHARYAT-release.apk"
Copy-Item -Force $BuiltApk $OutApk

if ((Test-Path $KeyProps) -and (Get-Command jarsigner -ErrorAction SilentlyContinue)) {
  Write-Host "Verifying AAB signature with jarsigner..." -ForegroundColor Cyan
  & jarsigner -verify $OutAab | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "AAB signature verification failed!" }
}

$aabInfo = Get-Item $OutAab
$apkInfo = Get-Item $OutApk
Write-Host ("SUCCESS! Play Store AAB ready: {0} ({1:N2} MB)" -f $aabInfo.FullName, ($aabInfo.Length / 1MB)) -ForegroundColor Green
Write-Host ("Release APK ready:            {0} ({1:N2} MB)" -f $apkInfo.FullName, ($apkInfo.Length / 1MB)) -ForegroundColor Green
